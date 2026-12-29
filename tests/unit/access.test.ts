import {expect, test} from 'vitest'
import {access, secret, type Telegram} from '../../gate/access'
import gate from '../../gate/middleware'
import {memoryShelf} from '../../gate/shelf'

const KEY = 'k'.repeat(64), OWNER = 777
async function world({bound = true} = {}) {
  const shelf = memoryShelf(), sent: {method: string; body: Record<string, any>}[] = []
  const clock = {now: Date.UTC(2026, 11, 29, 8)}
  const telegram: Telegram = async (method, body) => { sent.push({method, body}); return method === 'getMe' ? {username: 'put_bot'} : {} }
  const a = access(shelf, telegram, KEY, {now: () => clock.now})
  const ask = (body: object, cookie = '', ip = '1.1.1.1') => a.visitor(new Request('https://put.example/api/access', {method: 'POST', body: JSON.stringify(body), headers: {'content-type': 'application/json', cookie, 'x-real-ip': ip}}))
  const hook = async (update: object, token?: string) => a.hook(new Request('https://put.example/api/telegram', {method: 'POST', body: JSON.stringify(update), headers: {'content-type': 'application/json', 'x-telegram-bot-api-secret-token': token ?? await secret(KEY, 'hook')}}))
  const say = (text: string, from = OWNER) => hook({message: {text, from: {id: from}, chat: {id: from, type: 'private'}}})
  const press = (data: string, from = OWNER) => hook({callback_query: {id: 'q', data, from: {id: from}, message: {message_id: 5, chat: {id: from}}}})
  const open = (cookie: string, path = '/koran/') => gate(new Request(`https://put.example${path}`, {headers: {cookie}}), undefined, '4821739056', {key: KEY, ready: true, allowed: a.allowed, now: () => clock.now})
  if (bound) { await say(`/start ${await secret(KEY, 'pair')}`); sent.length = 0 }
  return {a, ask, hook, say, press, open, sent, clock, shelf}
}
const cookieOf = (r: Response) => r.headers.get('set-cookie')!.split(';')[0]!
const passed = (r: Response) => r.headers.get('x-middleware-next') === '1'
const buttons = (m: {body: Record<string, any>}) => m.body.reply_markup.inline_keyboard.flat() as {text: string; callback_data: string}[]

test('запрос приходит владельцу с именем, номером и двумя кнопками, но сам по себе не впускает', async () => {
  const w = await world(), r = await w.ask({op: 'ask', name: '  Айбек \n Т. '}), {number} = await r.json() as {number: string}
  expect(r.status).toBe(201)
  expect(w.sent).toHaveLength(1)
  expect(w.sent[0]).toMatchObject({method: 'sendMessage', body: {chat_id: OWNER}})
  expect(w.sent[0]!.body.text).toContain('Айбек Т.')
  expect(w.sent[0]!.body.text).toContain(number)
  expect(buttons(w.sent[0]!).map(b => b.text)).toEqual(['Разрешить', 'Отказать'])
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax']) expect(r.headers.get('set-cookie')).toContain(part)
  expect((await w.open(cookieOf(r))).status).toBe(401)
  expect(await (await w.ask({op: 'state'}, cookieOf(r))).json()).toMatchObject({state: 'wait', number})
})
test('«Разрешить» впускает только того, кто просил; «Закрыть доступ» действует не позже чем через сутки', async () => {
  const w = await world(), mine = cookieOf(await w.ask({op: 'ask', name: 'Айбек'})), other = cookieOf(await w.ask({op: 'ask', name: 'Чужой'}))
  const yes = buttons(w.sent[0]!)[0]!.callback_data
  expect((await w.press(yes)).status).toBe(200)
  expect(buttons(w.sent.find(m => m.method === 'editMessageText')!).map(b => b.text)).toEqual(['Закрыть доступ'])
  const r = await w.ask({op: 'state'}, mine), pass = cookieOf(r)
  expect(await r.json()).toMatchObject({state: 'yes'})
  expect(passed(await w.open(pass))).toBe(true)
  expect(await (await w.ask({op: 'state'}, other)).json()).toMatchObject({state: 'wait'})
  // через сутки пропуск продлевается сам
  w.clock.now += 25 * 3_600_000
  const later = await w.open(pass)
  expect(passed(later)).toBe(true)
  const fresh = cookieOf(later)
  expect(fresh).not.toBe(pass)
  await w.press(yes.replace('yes', 'no'))
  w.clock.now += 25 * 3_600_000
  expect((await w.open(fresh)).status).toBe(401)
  expect((await w.open(pass)).status).toBe(401)
})
test('решать может только владелец, а сообщения без пароля Telegram не принимаются', async () => {
  const w = await world(), c = cookieOf(await w.ask({op: 'ask', name: 'Айбек'})), yes = buttons(w.sent[0]!)[0]!.callback_data
  await w.press(yes, 999)
  expect((await w.hook({callback_query: {id: 'q', data: yes, from: {id: OWNER}}}, 'x')).status).toBe(401)
  expect(await (await w.ask({op: 'state'}, c)).json()).toMatchObject({state: 'wait'})
})
test('владельцем становится первый, кто открыл личную ссылку: другого потом не подставить', async () => {
  const w = await world({bound: false})
  expect((await w.ask({op: 'ask', name: 'Айбек'})).status).toBe(503)
  await w.say('/start', 1); await w.say('/start 0000', 1)
  expect((await w.ask({op: 'ask', name: 'Айбек'})).status).toBe(503)
  const pair = await secret(KEY, 'pair')
  await w.say(`/start ${pair}`); await w.say(`/start ${pair}`, 1)
  w.sent.length = 0
  await w.ask({op: 'ask', name: 'Айбек'})
  expect(w.sent[0]!.body.chat_id).toBe(OWNER)
})
test('поддельный пропуск и чужой секрет не действуют', async () => {
  const w = await world(), c = cookieOf(await w.ask({op: 'ask', name: 'Айбек'})), id = c.match(/=([0-9a-f]{32})/)![1]!
  await w.press(`yes:${id}`)
  expect(await (await w.ask({op: 'state'}, `zapros=${id}.${'0'.repeat(64)}`)).json()).toMatchObject({state: 'none'})
  for (const bad of [`gost=${id}.${w.clock.now + 1e9}.${'0'.repeat(64)}`, `gost=${id}`, 'gost=', c]) expect((await w.open(bad)).status, bad).toBe(401)
})
test('плохие и слишком частые запросы владельца не беспокоят', async () => {
  const w = await world()
  for (const name of ['', '   ', 5, 'я'.repeat(61)]) expect((await w.ask({op: 'ask', name})).status, String(name)).toBe(400)
  expect(w.sent).toHaveLength(0)
  for (let i = 0; i < 3; i++) expect((await w.ask({op: 'ask', name: 'А'})).status).toBe(201)
  expect((await w.ask({op: 'ask', name: 'А'})).status).toBe(429)
  expect(w.sent).toHaveLength(3)
})
test('если сообщение не ушло, человеку не говорят, что запрос отправлен', async () => {
  const shelf = memoryShelf(), ok: Telegram = async () => ({}), broken: Telegram = async () => { throw new Error('нет связи') }
  await access(shelf, ok, KEY).hook(new Request('https://x/', {method: 'POST', headers: {'x-telegram-bot-api-secret-token': await secret(KEY, 'hook')}, body: JSON.stringify({message: {text: `/start ${await secret(KEY, 'pair')}`, from: {id: 1}, chat: {id: 1, type: 'private'}}})}))
  const r = await access(shelf, broken, KEY).visitor(new Request('https://x/', {method: 'POST', headers: {'content-type': 'application/json'}, body: '{"op":"ask","name":"А"}'}))
  expect(r.status).toBe(503)
  expect(r.headers.get('set-cookie')).toBeNull()
})
test('личная ссылка владельца подключает бота к сайту и открывает его в Telegram, чужая не действует', async () => {
  const w = await world(), setup = (token: string) => w.a.hook(new Request(`http://localhost/api/telegram?k=${token}`, {headers: {host: 'put.example'}}))
  expect((await setup('x')).status).toBe(401)
  expect(w.sent).toHaveLength(0)
  const r = await setup(await secret(KEY, 'setup'))
  expect(r.status).toBe(303)
  expect(r.headers.get('location')).toBe(`https://t.me/put_bot?start=${await secret(KEY, 'pair')}`)
  expect(w.sent.find(m => m.method === 'setWebhook')!.body).toMatchObject({url: 'https://put.example/api/telegram', secret_token: await secret(KEY, 'hook')})
})
test('на странице входа просьба о доступе есть, только когда бот подключён; код работает по-прежнему', async () => {
  const at = async (ready: boolean) => (await gate(new Request('https://put.example/'), undefined, '4821739056', {key: KEY, ready, allowed: async () => false, now: Date.now})).text()
  expect(await at(true)).toContain('Попросить доступ')
  expect(await at(false)).not.toContain('Попросить доступ')
  for (const ready of [true, false]) expect(await at(ready)).toContain('Код из приглашения')
})
