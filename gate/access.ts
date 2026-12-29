import type {Shelf} from './shelf'

/*
 * Доступ через Telegram: человек просит на странице входа, владелец отвечает кнопкой в боте.
 * В записи только имя, которое человек назвал, номер запроса, ответ и отпечаток секрета. Пропуск живёт сутки
 * и продлевается сам, пока владелец не закрыл доступ.
 */
export type Telegram = (method: string, body: Record<string, unknown>) => Promise<{username?: string}>
type State = 'wait' | 'yes' | 'no'
type Row = {name: string; number: string; key: string; state: State; at: number}
type Update = {
  message?: {text?: string; from?: {id: number}; chat: {id: number; type: string}}
  callback_query?: {id: string; data?: string; from: {id: number}; message?: {message_id: number; chat: {id: number}}}
}

export const DAY = 86_400_000
const HOUR = 3_600_000, YEAR = 34_560_000
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map(x => x.toString(16).padStart(2, '0')).join('')
const random = (n: number) => hex(crypto.getRandomValues(new Uint8Array(n)))
const same = (a: string, b: string) => { let diff = a.length ^ b.length; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i); return diff === 0 }
/** Подпись ключом сервера. Из одного ключа выходят и пароли для Telegram, и личная ссылка владельца. */
export async function secret(key: string, what: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign'])
  // метка запуска в Telegram не длиннее 64 знаков
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`put-${what}`)))
}
const read = (request: Request, name: string) => (request.headers.get('cookie') ?? '').split(/;\s*/).find(c => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? ''
const cookie = (name: string, value: string) => `${name}=${value}; Path=/; Max-Age=${YEAR}; HttpOnly; Secure; SameSite=Lax`

export const pass = async (key: string, id: string, now: number) => { const until = now + DAY; return cookie('gost', `${id}.${until}.${await secret(key, `gost:${id}.${until}`)}`) }
/** Чей это пропуск и не истёк ли он. null: пропуска нет или он поддельный. */
export async function holder(request: Request, key: string, now: number): Promise<{id: string; fresh: boolean} | null> {
  const [, id, until, sign] = read(request, 'gost').match(/^([0-9a-f]{32})\.(\d{13})\.([0-9a-f]{64})$/) ?? []
  return id && same(sign!, await secret(key, `gost:${id}.${until}`)) ? {id, fresh: +until! > now} : null
}

const reply = (status: number, body: object, more: Record<string, string> = {}) => new Response(JSON.stringify(body), {status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...more}})
const keys = (id: string, state: State) => ({inline_keyboard: [[...(state === 'yes' ? [] : [{text: 'Разрешить', callback_data: `yes:${id}`}]), ...(state === 'no' ? [] : [{text: state === 'yes' ? 'Закрыть доступ' : 'Отказать', callback_data: `no:${id}`}])]]})
const told: Record<State, string> = {wait: 'Просит доступ к сайту «Путь».', yes: 'Доступ открыт.', no: 'Доступа нет.'}
const card = (r: Row) => `${r.name}\nЗапрос № ${r.number}\n\n${told[r.state]}`

export function access(shelf: Shelf, telegram: Telegram, key: string, {now = Date.now}: {now?: () => number} = {}) {
  const row = async (id: string) => { const r = await shelf.get(`r-${id}`); return r && {row: JSON.parse(r.text) as Row, tag: r.tag} }
  const owner = async () => { const r = await shelf.get('owner'); return r ? (JSON.parse(r.text) as {id: number}).id : null }
  // счётчик живёт в памяти одного экземпляра сервера: от случайной назойливости хватает
  let asked: {ip: string; at: number}[] = []

  async function ask(request: Request, given: unknown) {
    const name = typeof given === 'string' ? given.replace(/[\p{C}\s]+/gu, ' ').trim() : ''
    if (!name || name.length > 60) return reply(400, {error: 'name'})
    const ip = request.headers.get('x-real-ip') ?? ''
    asked = asked.filter(x => now() - x.at < HOUR)
    if (asked.length >= 30 || asked.filter(x => x.ip === ip).length >= 3) return reply(429, {error: 'wait'})
    const to = await owner()
    if (to === null) return reply(503, {error: 'later'})
    asked.push({ip, at: now()})
    const id = random(16), own = random(32), number = String(1000 + crypto.getRandomValues(new Uint32Array(1))[0]! % 9000)
    const r: Row = {name, number, key: await secret(key, `own:${own}`), state: 'wait', at: now()}
    await shelf.add(`r-${id}`, JSON.stringify(r))
    await telegram('sendMessage', {chat_id: to, text: card(r), reply_markup: keys(id, 'wait')})
    return reply(201, {state: 'wait', number}, {'set-cookie': cookie('zapros', `${id}.${own}`)})
  }
  async function state(request: Request) {
    const [, id, own] = read(request, 'zapros').match(/^([0-9a-f]{32})\.([0-9a-f]{64})$/) ?? []
    const r = id ? (await row(id))?.row : undefined
    if (!r || !same(r.key, await secret(key, `own:${own}`))) return reply(200, {state: 'none'})
    return reply(200, {state: r.state, number: r.number}, r.state === 'yes' ? {'set-cookie': await pass(key, id!, now())} : {})
  }
  async function decide(id: string, to: State): Promise<Row | null> {
    for (let i = 0; i < 3; i++) {
      const found = await row(id)
      if (!found) return null
      const next = {...found.row, state: to}
      if (found.row.state === to || (await shelf.swap(`r-${id}`, JSON.stringify(next), found.tag))) return next
    }
    throw new Error('busy')
  }
  async function update({message: m, callback_query: q}: Update) {
    if (m?.chat.type === 'private' && m.from && m.text?.startsWith('/start ') && same(m.text.slice(7).trim(), await secret(key, 'pair'))) {
      const first = await shelf.add('owner', JSON.stringify({id: m.from.id}))
      if (first || (await owner()) === m.from.id) await telegram('sendMessage', {chat_id: m.chat.id, text: 'Готово. Сюда будут приходить запросы на доступ к сайту «Путь». Под каждым есть кнопки «Разрешить» и «Отказать».'})
      return
    }
    const [, to, id] = q?.data?.match(/^(yes|no):([0-9a-f]{32})$/) ?? []
    if (!q || !id || q.from.id !== (await owner())) return
    const r = await decide(id, to as State)
    // ответ уже записан: если Telegram не обновит сообщение, решение всё равно действует
    const show = [telegram('answerCallbackQuery', {callback_query_id: q.id, text: r ? told[r.state] : 'Такого запроса нет.'})]
    if (r && q.message) show.push(telegram('editMessageText', {chat_id: q.message.chat.id, message_id: q.message.message_id, text: card(r), reply_markup: keys(id, r.state)}))
    await Promise.allSettled(show)
  }
  const safely = async (f: () => Promise<Response>) => { try { return await f() } catch (e) { console.error('access:', e instanceof Error ? e.name : 'error'); return reply(503, {error: 'later'}) } }

  return {
    /** Продлевать ли пропуск. */
    allowed: async (id: string) => (await row(id))?.row.state === 'yes',
    visitor: (request: Request) => safely(async () => {
      if (request.method !== 'POST' || !/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) return reply(415, {error: 'bad'})
      const a = await request.json().catch(() => null) as {op?: string; name?: unknown} | null
      return a?.op === 'ask' ? ask(request, a.name) : a?.op === 'state' ? state(request) : reply(400, {error: 'bad'})
    }),
    hook: (request: Request) => safely(async () => {
      if (request.method === 'GET') {
        if (!same(new URL(request.url).searchParams.get('k') ?? '', await secret(key, 'setup'))) return reply(401, {})
        // адрес сайта могут сменить: берём тот, по которому пришла настройка
        await telegram('setWebhook', {url: `https://${request.headers.get('host')}/api/telegram`, secret_token: await secret(key, 'hook'), allowed_updates: ['message', 'callback_query'], drop_pending_updates: true})
        return new Response(null, {status: 303, headers: {location: `https://t.me/${(await telegram('getMe', {})).username}?start=${await secret(key, 'pair')}`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer'}})
      }
      if (request.method !== 'POST' || !same(request.headers.get('x-telegram-bot-api-secret-token') ?? '', await secret(key, 'hook'))) return reply(401, {})
      const u = await request.json().catch(() => null) as Update | null
      if (u) await update(u)
      return reply(200, {})
    }),
  }
}
