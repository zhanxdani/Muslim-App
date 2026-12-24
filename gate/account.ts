import type {Shelf} from './shelf'

/*
 * Аккаунты. Сервер видит только: метку имени, отпечаток ключа входа, номер записи и сам прогресс, зашифрованный на устройстве.
 * Ни имени, ни пароля, ни занятий он не знает. Подробнее: docs/superpowers/specs/2026-12-24-progress-account-design.md
 */
type Saved = {v: 1; key: string; rev: number; box: string}
type Ask = {op: 'create' | 'load' | 'save' | 'password' | 'remove'; id: string; auth: string; box: string; next: string; rev?: number}

const MAX = 262_144, HEX = /^[0-9a-f]{64}$/, BOX = /^[A-Za-z0-9+/]+={0,2}$/, MIN = 60_000
const reply = (status: number, body: object = {}) => new Response(JSON.stringify(body), {status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff'}})
const no = (status: number, error: string, more: object = {}) => reply(status, {error, ...more})
const print = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`put-key:${s}`)))].map(b => b.toString(16).padStart(2, '0')).join('')
/** Время сравнения не зависит от того, где различие. */
const same = (a: string, b: string) => { let diff = a.length ^ b.length; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i); return diff === 0 }

/** Что нужно каждому действию, кроме метки и ключа. Лишнее не читается. */
const NEEDS: Record<Ask['op'], (keyof Ask)[]> = {create: ['box'], load: [], save: ['rev', 'box'], password: ['rev', 'box', 'next'], remove: []}
function parse(text: string): Ask | null {
  let a: Partial<Ask> | null
  try { a = JSON.parse(text) as Partial<Ask> | null } catch { return null }
  if (typeof a !== 'object' || !a || typeof a.op !== 'string' || !Object.hasOwn(NEEDS, a.op)) return null
  const good: Record<string, (x: unknown) => boolean> = {
    id: x => typeof x === 'string' && HEX.test(x), rev: x => Number.isInteger(x) && (x as number) > 0, box: x => typeof x === 'string' && BOX.test(x),
  }
  good.auth = good.next = good.id!
  const fits = ['id', 'auth', ...NEEDS[a.op]].every(k => good[k]!(a[k as keyof Ask])) && (a.rev === undefined || good.rev!(a.rev))
  return fits ? (a as Ask) : null
}

/** Счётчик событий за последние минуты. Живёт в памяти одного экземпляра сервера: от подбора спасает вместе с длинным паролем и входом по коду. */
function counter(max: number, minutes: number, now: () => number) {
  const seen = new Map<string, number[]>()
  const recent = (key: string) => (seen.get(key) ?? []).filter(t => now() - t < minutes * MIN)
  return {
    full: (key: string) => recent(key).length >= max,
    add(key: string) {
      if (seen.size > 5_000) for (const k of seen.keys()) if (!recent(k).length) seen.delete(k)
      seen.set(key, [...recent(key), now()])
    },
  }
}

export function accounts(shelf: Shelf, {now = Date.now, limited = false}: {now?: () => number; limited?: boolean} = {}) {
  const asked = counter(300, 10, now), made = counter(30, 60, now), missed = counter(10, 15, now), missedAll = counter(100, 15, now)
  return async function handle(request: Request): Promise<Response> {
    if (request.method !== 'POST') return no(405, 'bad')
    if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) return no(415, 'bad')
    if (Number(request.headers.get('content-length')) > MAX) return no(413, 'big')
    const text = await request.text()
    if (text.length > MAX) return no(413, 'big')
    const a = parse(text), ip = request.headers.get('x-real-ip') ?? '', pair = `${a?.id} ${ip}`
    if (limited) {
      if (asked.full(ip)) return no(429, 'wait')
      asked.add(ip)
    }
    if (!a) return no(400, 'bad')
    if (limited && (a.op === 'create' ? made.full(ip) : missed.full(pair) || missedAll.full(a.id))) return no(429, 'wait')
    try {
      const key = await print(a.auth), write = (x: Omit<Saved, 'v'>) => JSON.stringify({v: 1, ...x} satisfies Saved)
      if (a.op === 'create') {
        if (!(await shelf.add(a.id, write({key, rev: 1, box: a.box})))) return no(409, 'taken')
        made.add(ip)
        return reply(201, {rev: 1})
      }
      const found = await shelf.get(a.id), was = found && (JSON.parse(found.text) as Saved)
      if (!found || !was || !same(was.key, key)) { missed.add(pair); missedAll.add(a.id); return no(401, 'denied') }
      const {rev, box} = was
      if (a.op === 'load') return reply(200, a.rev === rev ? {rev} : {rev, box})
      if (a.op === 'remove') return (await shelf.drop(a.id, found.tag)) ? reply(200) : no(503, 'later')
      if (a.rev !== rev) return no(409, 'stale', {rev, box})
      if (await shelf.swap(a.id, write({key: a.op === 'password' ? await print(a.next) : key, rev: rev + 1, box: a.box}), found.tag)) return reply(200, {rev: rev + 1})
      const fresh = JSON.parse((await shelf.get(a.id))?.text ?? 'null') as Saved | null
      return fresh && same(fresh.key, key) ? no(409, 'stale', {rev: fresh.rev, box: fresh.box}) : no(401, 'denied')
    } catch (e) {
      console.error('account:', e instanceof Error ? e.name : 'error')
      return no(503, 'later')
    }
  }
}
