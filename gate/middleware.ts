import {DAY, holder, pass} from './access'
import {door, SAFE} from './door'
import {real} from './telegram'

type Guests = {key: string; ready: boolean; allowed: (id: string) => Promise<boolean>; now?: () => number}

/** Вход на закрытый показ: без кода не отдаётся ни одна страница. На Vercel стоит перед каждым запросом. */
export default async function gate(request: Request, _context?: unknown, given = process.env.CODE, guests: Guests = real, pair = process.env.GUEST_LOGIN): Promise<Response> {
  const url = new URL(request.url), code = digits(given), login = pair?.match(/^([^:]+):(.+)$/)
  const no = (note: string) => door(401, note, {ask: guests.ready, login: !!login})
  // без настоящего кода закрыто для всех
  if (code.length < 10) return door(503, 'Вход пока не настроен.')
  const key = await hash(code), typed = url.searchParams.get('kod')
  if (typed !== null) {
    if ((await hash(digits(typed))) !== key) return no('Код не подошёл. Проверьте цифры и попробуйте ещё раз.')
    url.searchParams.delete('kod')
    return enter(url, 'vhod', key)
  }
  // общий вход по имени и паролю: пара стоит в настройках сайта, без неё такого входа нет. Отметка своя: сменили пару, и старые отметки не действуют
  const shared = login && (await hash(`login:${tidy(login[1])}:${login[2]}`))
  if (shared && request.method === 'POST' && /^application\/x-www-form-urlencoded\b/i.test(request.headers.get('content-type') ?? '')) {
    const f = new URLSearchParams(await request.text())
    if ((await hash(`login:${tidy(f.get('imya'))}:${(f.get('parol') ?? '').trim()}`)) !== shared) return no('Имя или пароль не подошли. Попробуйте ещё раз.')
    return enter(url, 'imya', shared)
  }
  const marks = (request.headers.get('cookie') ?? '').split(/;\s*/), inside = marks.includes(`vhod=${key}`) || (!!shared && marks.includes(`imya=${shared}`))
  let renewed: string | undefined
  if (!inside && !OPEN.test(url.pathname)) {
    const now = (guests.now ?? Date.now)(), guest = guests.ready ? await holder(request, guests.key, now) : null
    if (guest && !guest.fresh && (await still(guests, guest.id, now))) renewed = await pass(guests.key, guest.id, now)
    if (!guest?.fresh && !renewed) return no('Сайт пока открыт только для приглашённых.')
  }
  // так Vercel понимает «пропустить дальше»
  return new Response(null, {headers: {'x-middleware-next': '1', 'x-robots-tag': 'noindex, nofollow', ...SAFE, ...(renewed ? {'set-cookie': renewed} : {})}})
}

/** Страница просит десятки файлов сразу: о каждом госте спрашиваем хранилище один раз в минуту. Нет ответа: не впускаем. */
const known = new WeakMap<Guests, Map<string, {at: number; answer: Promise<boolean>}>>()
function still(guests: Guests, id: string, now: number) {
  const mine = known.get(guests) ?? new Map<string, {at: number; answer: Promise<boolean>}>()
  known.set(guests, mine)
  const was = mine.get(id)
  if (was && now - was.at < DAY / 1440) return was.answer
  const answer = guests.allowed(id).catch(() => { mine.delete(id); return false })
  if (mine.size > 1000) mine.clear()
  mine.set(id, {at: now, answer})
  return answer
}

/** Религиозных текстов здесь нет, а браузер просит эти файлы без отметки о входе. Просьбу о доступе шлёт тот, у кого доступа ещё нет, а нажатия владельца — Telegram.
    sw.js без входа нужен телефону, у которого доступ закончился: иначе он вечно показывал бы старую версию из запаса. Страниц и их адресов в нём нет. */
const OPEN = /^\/((ky\/)?(manifest\.webmanifest|robots\.txt|sw\.js|(apple-)?icon(-\w+)?\.(png|svg)|app-(ru|ky)-\w+\.jpg)|api\/(access|telegram)\/?)$/
const enter = (url: URL, name: string, mark: string) => new Response(null, {status: 303, headers: {location: url.href, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'set-cookie': `${name}=${mark}; Path=/; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax`}})
/** Телефон сам ставит в имени большую букву и пробел в конце. */
const tidy = (s: string | null | undefined) => (s ?? '').trim().toLowerCase()
const digits = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '')
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`put:${s}`)))].map(b => b.toString(16).padStart(2, '0')).join('')
