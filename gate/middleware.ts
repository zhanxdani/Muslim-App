import {door, SAFE} from './door'

/** Вход на закрытый показ: без кода не отдаётся ни одна страница. На Vercel стоит перед каждым запросом. */
export default async function gate(request: Request, _context?: unknown, given = process.env.CODE): Promise<Response> {
  const url = new URL(request.url), code = digits(given)
  // без настоящего кода закрыто для всех
  if (code.length < 10) return door(503, 'Вход пока не настроен.')
  const key = await hash(code), typed = url.searchParams.get('kod')
  if (typed !== null) {
    if ((await hash(digits(typed))) !== key) return door(401, 'Код не подошёл. Проверьте цифры и попробуйте ещё раз.')
    url.searchParams.delete('kod')
    return new Response(null, {status: 303, headers: {location: url.href, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'set-cookie': `vhod=${key}; Path=/; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax`}})
  }
  const inside = (request.headers.get('cookie') ?? '').split(/;\s*/).includes(`vhod=${key}`)
  if (!inside && !OPEN.test(url.pathname)) return door(401, 'Сайт пока открыт только для приглашённых.')
  // так Vercel понимает «пропустить дальше»
  return new Response(null, {headers: {'x-middleware-next': '1', 'x-robots-tag': 'noindex, nofollow', ...SAFE}})
}

/** Религиозных текстов здесь нет, а браузер просит эти файлы без отметки о входе. */
const OPEN = /^\/(ky\/)?(manifest\.webmanifest|robots\.txt|(apple-)?icon(-\w+)?\.(png|svg))$/
const digits = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '')
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`put:${s}`)))].map(b => b.toString(16).padStart(2, '0')).join('')
