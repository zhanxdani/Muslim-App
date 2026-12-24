import {expect, test} from 'vitest'
import {accounts} from '../../gate/account'
import {memoryShelf, type Shelf} from '../../gate/shelf'

const ID = 'a'.repeat(64), AUTH = 'b'.repeat(64), OTHER = 'c'.repeat(64)
const site = (shelf: Shelf = memoryShelf(), now = () => 0) => {
  const handle = accounts(shelf, {now, limited: true})
  return async (body: unknown, {ip = '1.1.1.1', raw}: {ip?: string; raw?: RequestInit} = {}) => {
    const r = await handle(new Request('https://put.example/api/account', raw ?? {method: 'POST', headers: {'content-type': 'application/json', 'x-real-ip': ip}, body: JSON.stringify(body)}))
    expect(r.headers.get('cache-control')).toBe('no-store')
    return {status: r.status, ...(await r.json()) as {rev?: number; box?: string; error?: string}}
  }
}

test('создать, открыть, сохранить', async () => {
  const ask = site()
  expect(await ask({op: 'create', id: ID, auth: AUTH, box: 'AAAA'})).toEqual({status: 201, rev: 1})
  expect(await ask({op: 'load', id: ID, auth: AUTH})).toEqual({status: 200, rev: 1, box: 'AAAA'})
  expect(await ask({op: 'save', id: ID, auth: AUTH, rev: 1, box: 'BBBB'})).toEqual({status: 200, rev: 2})
  expect(await ask({op: 'load', id: ID, auth: AUTH})).toEqual({status: 200, rev: 2, box: 'BBBB'})
  expect(await ask({op: 'load', id: ID, auth: AUTH, rev: 2})).toEqual({status: 200, rev: 2})
})
test('занятое имя второй раз не создаётся и чужая запись не портится', async () => {
  const ask = site()
  await ask({op: 'create', id: ID, auth: AUTH, box: 'AAAA'})
  expect(await ask({op: 'create', id: ID, auth: OTHER, box: 'CCCC'})).toEqual({status: 409, error: 'taken'})
  expect((await ask({op: 'load', id: ID, auth: AUTH})).box).toBe('AAAA')
})
test('без верного пароля не отдаётся, не меняется и не удаляется ничего; несуществующее имя отвечает так же', async () => {
  const ask = site()
  await ask({op: 'create', id: ID, auth: AUTH, box: 'AAAA'})
  const no = {status: 401, error: 'denied'}
  expect(await ask({op: 'load', id: ID, auth: OTHER})).toEqual(no)
  expect(await ask({op: 'load', id: OTHER, auth: AUTH})).toEqual(no)
  expect(await ask({op: 'save', id: ID, auth: OTHER, rev: 1, box: 'CCCC'})).toEqual(no)
  expect(await ask({op: 'password', id: ID, auth: OTHER, next: OTHER, rev: 1, box: 'CCCC'})).toEqual(no)
  expect(await ask({op: 'remove', id: ID, auth: OTHER})).toEqual(no)
  expect(await ask({op: 'load', id: ID, auth: AUTH})).toEqual({status: 200, rev: 1, box: 'AAAA'})
})
test('устаревшая копия не затирает новую: сервер возвращает свежую', async () => {
  const ask = site()
  await ask({op: 'create', id: ID, auth: AUTH, box: 'AAAA'})
  await ask({op: 'save', id: ID, auth: AUTH, rev: 1, box: 'BBBB'})
  expect(await ask({op: 'save', id: ID, auth: AUTH, rev: 1, box: 'CCCC'})).toEqual({status: 409, error: 'stale', rev: 2, box: 'BBBB'})
})
test('две записи в одну секунду: проходит одна, вторая получает свежую копию', async () => {
  const ask = site()
  await ask({op: 'create', id: ID, auth: AUTH, box: 'AAAA'})
  const both = await Promise.all(['BBBB', 'CCCC'].map(box => ask({op: 'save', id: ID, auth: AUTH, rev: 1, box})))
  expect(both.map(r => r.status).sort()).toEqual([200, 409])
  expect(both.find(r => r.status === 409)!.box).toBe((await ask({op: 'load', id: ID, auth: AUTH})).box)
})
test('смена пароля: старый больше не подходит', async () => {
  const ask = site()
  await ask({op: 'create', id: ID, auth: AUTH, box: 'AAAA'})
  expect(await ask({op: 'password', id: ID, auth: AUTH, next: OTHER, rev: 1, box: 'BBBB'})).toEqual({status: 200, rev: 2})
  expect((await ask({op: 'load', id: ID, auth: AUTH})).status).toBe(401)
  expect(await ask({op: 'load', id: ID, auth: OTHER})).toEqual({status: 200, rev: 2, box: 'BBBB'})
})
test('удалённый аккаунт исчезает, имя освобождается', async () => {
  const shelf = memoryShelf(), ask = site(shelf)
  await ask({op: 'create', id: ID, auth: AUTH, box: 'AAAA'})
  expect(await ask({op: 'remove', id: ID, auth: AUTH})).toEqual({status: 200})
  expect(await shelf.get(ID)).toBeNull()
  expect((await ask({op: 'create', id: ID, auth: OTHER, box: 'CCCC'})).status).toBe(201)
})
test('в хранилище нет того, чем входят', async () => {
  const shelf = memoryShelf()
  await site(shelf)({op: 'create', id: ID, auth: AUTH, box: 'AAAA'})
  expect((await shelf.get(ID))!.text).not.toContain(AUTH)
})
test('непонятные запросы отклоняются', async () => {
  const ask = site(), ok = {op: 'create', id: ID, auth: AUTH, box: 'AAAA'}
  for (const bad of [{...ok, op: 'list'}, {...ok, id: '../../x'}, {...ok, id: ID.toUpperCase()}, {...ok, auth: 'b'}, {...ok, box: 'нет'}, {...ok, box: ''}, {...ok, box: 5}, null, [], 'x', {op: 'save', id: ID, auth: AUTH, box: 'AAAA'}, {op: 'save', id: ID, auth: AUTH, rev: 0.5, box: 'AAAA'}])
    expect(await ask(bad), JSON.stringify(bad)).toEqual({status: 400, error: 'bad'})
  expect((await ask({...ok, box: 'A'.repeat(300_000)})).status).toBe(413)
  expect((await ask(null, {raw: {method: 'GET'}})).status).toBe(405)
  expect((await ask(null, {raw: {method: 'POST', headers: {'content-type': 'text/plain'}, body: JSON.stringify(ok)}})).status).toBe(415)
  expect((await ask(null, {raw: {method: 'POST', headers: {'content-type': 'application/json'}, body: '{оборвано'}})).status).toBe(400)
})
test('подбор пароля останавливается, хозяина с другого адреса это не запирает', async () => {
  let now = 0
  const ask = site(memoryShelf(), () => now)
  await ask({op: 'create', id: ID, auth: AUTH, box: 'AAAA'})
  for (let i = 0; i < 10; i++) expect((await ask({op: 'load', id: ID, auth: OTHER}, {ip: '6.6.6.6'})).status).toBe(401)
  expect(await ask({op: 'load', id: ID, auth: OTHER}, {ip: '6.6.6.6'})).toEqual({status: 429, error: 'wait'})
  expect((await ask({op: 'load', id: ID, auth: AUTH}, {ip: '6.6.6.6'})).status).toBe(429) // и верный тоже: иначе подбор узнал бы его
  expect((await ask({op: 'load', id: ID, auth: AUTH})).status).toBe(200)
  now += 16 * 60_000
  expect((await ask({op: 'load', id: ID, auth: AUTH}, {ip: '6.6.6.6'})).status).toBe(200)
})
test('сотни аккаунтов с одного адреса не создать', async () => {
  const ask = site()
  const all = []
  for (let i = 0; i < 40; i++) all.push((await ask({op: 'create', id: i.toString(16).padStart(64, '0'), auth: AUTH, box: 'AAAA'})).status)
  expect(all.filter(s => s === 201)).toHaveLength(30)
  expect(all.at(-1)).toBe(429)
})
test('хранилище не отвечает: понятный ответ без подробностей', async () => {
  const broken: Shelf = {...memoryShelf(), get: () => Promise.reject(new Error('store_abc token xyz'))}
  expect(await site(broken)({op: 'load', id: ID, auth: AUTH})).toEqual({status: 503, error: 'later'})
})
