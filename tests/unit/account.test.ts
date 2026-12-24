// @vitest-environment jsdom
import {beforeEach, expect, test, vi} from 'vitest'
import {accounts} from '../../gate/account'
import {memoryShelf} from '../../gate/shelf'

const NAME = 'Аружан 7', PASS = 'тюльпан у реки', d = '2026-12-24'
let shelf = memoryShelf(), online = true
const sent: string[] = []
beforeEach(() => {
  shelf = memoryShelf(); online = true; sent.length = 0
  const handle = accounts(shelf)
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (!online) throw new TypeError('Failed to fetch')
    sent.push(String(init.body))
    return handle(new Request(`https://put.example${url}`, {method: init.method!, headers: init.headers!, body: init.body!}))
  })
})
/** Отдельное устройство: своя память браузера и своя копия программы. */
async function device() {
  const memory = new Map<string, string>()
  const storage = {getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => { memory.set(k, v) }, removeItem: (k: string) => { memory.delete(k) }}
  vi.resetModules()
  vi.stubGlobal('localStorage', storage)
  const store = await import('@/progress/store'), account = await import('@/account/account')
  const on = <A extends unknown[], R>(f: (...a: A) => R) => (...a: A) => { vi.stubGlobal('localStorage', storage); return f(...a) }
  return {
    memory, saved: () => JSON.parse(memory.get('put.v1') ?? '{}'), now: on(account.accountNow),
    learn: on((id: string) => store.updateProgress(p => store.completeLesson(p, id, d))), change: on(store.updateProgress),
    create: on(account.createAccount), enter: on(account.signIn), sync: on(account.sync), leave: on(account.signOut), password: on(account.changePassword), remove: on(account.removeAccount),
  }
}

test('создать на одном устройстве, войти на другом: прогресс тот же', async () => {
  const phone = await device()
  phone.learn('intro-01')
  phone.change(p => ({...p, look: 'calm', cityId: 72}))
  expect(await phone.create(NAME, PASS)).toBe('ok')
  expect(phone.now()).toMatchObject({name: NAME, state: 'saved'})
  const laptop = await device()
  expect(await laptop.enter('  аружан   7 ', PASS, true)).toBe('ok') // регистр и лишние пробелы не мешают
  expect(laptop.saved()).toMatchObject({done: {'intro-01': d}, xp: 10, look: 'calm', met: true, cityId: null})
})
test('занятия на обоих устройствах, даже без связи, сходятся', async () => {
  const phone = await device()
  await phone.create(NAME, PASS)
  const laptop = await device()
  await laptop.enter(NAME, PASS, true)
  online = false
  phone.learn('intro-01'); await phone.sync()
  expect(phone.now()!.state).toBe('waiting')
  laptop.learn('intro-02')
  online = true
  await laptop.sync(); await phone.sync(); await laptop.sync()
  for (const it of [phone, laptop]) expect(it.saved()).toMatchObject({xp: 20, done: {'intro-01': d, 'intro-02': d}})
  expect(phone.now()!.state).toBe('saved')
})
test('без изменений ничего не записывается заново', async () => {
  const phone = await device()
  await phone.create(NAME, PASS)
  sent.length = 0
  await phone.sync(); await phone.sync()
  expect(sent.map(x => JSON.parse(x).op)).toEqual(['load', 'load'])
})
test('серверу не уходят ни имя, ни пароль, ни сам прогресс, ни город', async () => {
  const phone = await device()
  phone.learn('intro-01')
  phone.change(p => ({...p, cityId: 72}))
  await phone.create(NAME, PASS)
  const all = sent.join('\n') + (await shelf.get(JSON.parse(sent[0]!).id))!.text
  for (const secret of [NAME, NAME.toLowerCase(), PASS, 'intro-01', 'cityId', encodeURIComponent(NAME)]) expect(all).not.toContain(secret)
  expect(phone.memory.get('put.account')).not.toContain(PASS)
})
test('неверный пароль, занятое имя и нет связи различаются', async () => {
  const phone = await device()
  await phone.create(NAME, PASS)
  const other = await device()
  other.learn('intro-04')
  expect(await other.enter(NAME, 'не тот пароль', true)).toBe('denied')
  expect(await other.create(NAME, 'другой пароль')).toBe('taken')
  online = false
  expect(await other.enter(NAME, PASS, true)).toBe('offline')
  expect(other.now()).toBeNull()
  expect(other.saved().done).toEqual({'intro-04': d})
})
test('чужой прогресс на устройстве можно не добавлять', async () => {
  const phone = await device()
  phone.learn('intro-01')
  await phone.create(NAME, PASS)
  const family = await device()
  family.learn('intro-05')
  await family.enter(NAME, PASS, false)
  expect(family.saved().done).toEqual({'intro-01': d})
  await phone.sync()
  expect(phone.saved().done).toEqual({'intro-01': d})
})
test('выход сохраняет последнее и убирает прогресс с устройства', async () => {
  const phone = await device()
  await phone.create(NAME, PASS)
  phone.learn('intro-01')
  phone.change(p => ({...p, cityId: 72, look: 'calm'}))
  expect(await phone.leave()).toBe('ok')
  expect(phone.now()).toBeNull()
  expect(phone.memory.has('put.account')).toBe(false)
  expect(phone.saved()).toMatchObject({done: {}, xp: 0, days: [], met: true, cityId: 72, look: 'calm'})
  await phone.enter(NAME, PASS, true)
  expect(phone.saved().done).toEqual({'intro-01': d})
})
test('выход без связи не теряет занятия молча', async () => {
  const phone = await device()
  await phone.create(NAME, PASS)
  phone.learn('intro-01')
  online = false
  expect(await phone.leave()).toBe('offline')
  expect(phone.saved().done).toEqual({'intro-01': d})
  expect(await phone.leave(true)).toBe('ok')
  expect(phone.saved().done).toEqual({})
})
test('новый пароль: другое устройство просит войти снова и ничего не теряет', async () => {
  const phone = await device()
  await phone.create(NAME, PASS)
  const laptop = await device()
  await laptop.enter(NAME, PASS, true)
  phone.learn('intro-01')
  expect(await phone.password('новый пароль 1')).toBe('ok')
  laptop.learn('intro-02')
  await laptop.sync()
  expect(laptop.now()!.state).toBe('denied')
  expect(laptop.saved().done).toEqual({'intro-02': d})
  expect(await laptop.enter(NAME, 'новый пароль 1', true)).toBe('ok')
  expect(laptop.saved().done).toEqual({'intro-01': d, 'intro-02': d})
  await phone.sync()
  expect(phone.saved().xp).toBe(20)
})
test('аккаунт удаляется, прогресс на этом устройстве остаётся', async () => {
  const phone = await device()
  phone.learn('intro-01')
  await phone.create(NAME, PASS)
  expect(await phone.remove()).toBe('ok')
  expect(phone.now()).toBeNull()
  expect(phone.saved().done).toEqual({'intro-01': d})
  expect(await (await device()).enter(NAME, PASS, true)).toBe('denied')
})
test.each([['оборвана', '{"v":1,"done":'], ['стёрта', null]])('запись на устройстве %s: аккаунт её восстанавливает, а не стирает вслед за ней', async (_, text) => {
  const phone = await device()
  phone.learn('intro-01')
  phone.change(p => ({...p, marks: ['2:255'], prayers: {[d]: ['fajr']}, goal: 30}))
  await phone.create(NAME, PASS)
  const again = await device() // то же устройство после перезагрузки
  again.memory.set('put.account', phone.memory.get('put.account')!)
  again.memory.set('put.base', phone.memory.get('put.base')!)
  if (text) again.memory.set('put.v1', text)
  again.learn('intro-02') // успели позаниматься до встречи с сервером
  expect(await again.sync()).toBe('ok')
  for (const it of [again, phone]) { await it.sync(); expect(it.saved()).toMatchObject({done: {'intro-01': d, 'intro-02': d}, marks: ['2:255'], prayers: {[d]: ['fajr']}, goal: 30}) }
})
test('поля, которых эта версия ещё не знает, в аккаунте не пропадают', async () => {
  const phone = await device()
  phone.memory.set('put.v1', JSON.stringify({v: 1, met: true, done: {}, qibla: 'на север'}))
  await phone.create(NAME, PASS)
  const laptop = await device()
  await laptop.enter(NAME, PASS, true)
  laptop.learn('intro-01'); await laptop.sync()
  const third = await device()
  await third.enter(NAME, PASS, true)
  expect(third.saved()).toMatchObject({qibla: 'на север', done: {'intro-01': d}})
})
test('имя и пароль проверяются до отправки', async () => {
  const {nameError, passwordError} = await import('@/account/rules')
  expect(nameError('А')).toBe('short')
  expect(nameError('x'.repeat(31))).toBe('long')
  expect(nameError('ali@mail.kz')).toBe('signs')
  expect(nameError('+7 701 000 00 00')).toBe('signs')
  expect(nameError('Әлия-2')).toBeNull()
  expect(passwordError('1234567', NAME)).toBe('short')
  expect(passwordError('12345678', NAME)).toBe('easy')
  expect(passwordError('аружан 7', NAME)).toBe('easy')
  expect(passwordError(PASS, NAME)).toBeNull()
})
test('ответ сервера потерялся по дороге: повторения и дни поста не считаются дважды', async () => {
  const phone = await device()
  await phone.create(NAME, PASS)
  phone.change(p => ({...p, reviews: {[d]: 1}, debt: 2}))
  await phone.sync()
  phone.change(p => ({...p, reviews: {[d]: 2}, debt: 5}))
  // запись дошла, а ответ нет: так бывает, когда вкладку закрыли сразу после занятия
  const handle = accounts(shelf)
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => { await handle(new Request(`https://put.example${url}`, {method: init.method!, headers: init.headers!, body: init.body!})); throw new TypeError('Failed to fetch') })
  expect(await phone.sync()).toBe('offline')
  phone.learn('intro-01') // до следующей встречи человек успел позаниматься ещё
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => handle(new Request(`https://put.example${url}`, {method: init.method!, headers: init.headers!, body: init.body!})))
  expect(await phone.sync()).toBe('ok')
  expect(phone.saved()).toMatchObject({reviews: {[d]: 2}, debt: 5})
})
test('пароль сменили, а на устройстве входит другой человек: чужие занятия в его аккаунт не попадают', async () => {
  const phone = await device()
  phone.learn('intro-01')
  await phone.create(NAME, PASS)
  const laptop = await device()
  await laptop.enter(NAME, PASS, true)
  await laptop.password('совсем другой пароль')
  const other = await device()
  await other.create('Данияр 5', 'облако над степью')
  phone.learn('intro-02')
  expect(await phone.sync()).toBe('denied')
  expect(await phone.enter('Данияр 5', 'облако над степью', true)).toBe('ok')
  expect(phone.saved().done).toEqual({})
  expect(await other.sync()).toBe('ok')
  expect(other.saved().done).toEqual({})
})
test('аккаунт удалили на другом устройстве: с этого можно выйти, а не остаться у закрытой двери', async () => {
  const phone = await device()
  await phone.create(NAME, PASS)
  const laptop = await device()
  await laptop.enter(NAME, PASS, true)
  await laptop.remove()
  phone.learn('intro-01')
  expect(await phone.sync()).toBe('denied')
  expect(await phone.leave()).toBe('denied') // несохранённое не пропадает молча
  expect(await phone.leave(true)).toBe('ok')
  expect(phone.now()).toBeNull()
})
test('два устройства по разу повторили и восполнили день: считается и то и другое', async () => {
  const phone = await device()
  await phone.create(NAME, PASS)
  const laptop = await device()
  phone.change(p => ({...p, debt: 5}))
  await phone.sync()
  await laptop.enter(NAME, PASS, true)
  for (const it of [phone, laptop]) it.change(p => ({...p, reviews: {[d]: 1}, debt: 4}))
  await phone.sync(); await laptop.sync()
  expect(laptop.saved()).toMatchObject({reviews: {[d]: 2}, debt: 3})
})
test('ответ на смену пароля потерялся: после входа с новым паролем ничего не удвоилось', async () => {
  const phone = await device()
  await phone.create(NAME, PASS)
  phone.change(p => ({...p, reviews: {[d]: 1}, debt: 3}))
  const handle = accounts(shelf)
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => { const r = await handle(new Request(`https://put.example${url}`, {method: init.method!, headers: init.headers!, body: init.body!})); if (String(init.body).includes('"password"')) throw new TypeError('Failed to fetch'); return r })
  expect(await phone.password('новый пароль 1')).toBe('offline')
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => handle(new Request(`https://put.example${url}`, {method: init.method!, headers: init.headers!, body: init.body!})))
  expect(await phone.sync()).toBe('denied')
  expect(await phone.enter(NAME, 'новый пароль 1', true)).toBe('ok')
  expect(phone.saved()).toMatchObject({reviews: {[d]: 1}, debt: 3})
})
test('два устройства сделали ровно одно и то же: это два занятия, а не одна потерянная запись', async () => {
  const phone = await device()
  phone.change(p => ({...p, met: true, debt: 5}))
  await phone.create(NAME, PASS)
  const laptop = await device()
  await laptop.enter(NAME, PASS, true)
  for (const it of [phone, laptop]) it.change(p => ({...p, reviews: {[d]: 1}, debt: 4}))
  await phone.sync(); await laptop.sync()
  expect(laptop.saved()).toMatchObject({reviews: {[d]: 2}, debt: 3})
})
