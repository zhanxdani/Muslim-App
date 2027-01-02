import {readFileSync} from 'node:fs'
import {expect, test} from 'vitest'
import gate from '../../gate/middleware'

const CODE = '4821 7390 56'
const ask = (path: string, {code = CODE, cookie}: {code?: string; cookie?: string} = {}) => gate(new Request(`https://put.example${path}`, {headers: cookie ? {cookie} : {}}), undefined, code)
const passed = (r: Response) => r.headers.get('x-middleware-next') === '1'
const enter = async (code = CODE) => (await ask(`/?kod=${encodeURIComponent(code)}`)).headers.get('set-cookie')!.split(';')[0]!

test('без кода виден только вход, сами страницы не отдаются', async () => {
  for (const path of ['/', '/urok/purity-01/', '/urok/purity-01/index.txt', '/_next/static/a.js', '/zapas/list-mabc1234.json', '/ky/zapas/now.json', '/sw.js/x', '/namaz/fajr/', '/нет/']) {
    const r = await ask(path)
    expect(r.status, path).toBe(401)
    expect(await r.text(), path).toContain('Закрытый показ')
    expect(passed(r), path).toBe(false)
  }
})
test('ссылка с кодом впускает и убирает код из адреса', async () => {
  const r = await ask('/urok/purity-01/?kod=4821739056')
  expect(r.status).toBe(303)
  expect(r.headers.get('location')).toBe('https://put.example/urok/purity-01/')
  const cookie = r.headers.get('set-cookie')!
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) expect(cookie).toContain(part)
  expect(cookie).not.toContain('4821739056')
  const page = await ask('/urok/purity-01/', {cookie: `other=1; ${cookie.split(';')[0]}`})
  expect(page.status).toBe(200)
  expect(passed(page)).toBe(true)
})
test('код можно набрать с пробелами и чёрточками', async () => {
  expect((await ask('/?kod=48-217+39%20056')).status).toBe(303)
})
test('неверный код не впускает и говорит об этом', async () => {
  for (const wrong of ['4821739057', '', '482173905', 'abc']) {
    const r = await ask(`/?kod=${wrong}`)
    expect(r.status, wrong).toBe(401)
    expect(r.headers.get('set-cookie'), wrong).toBeNull()
    expect(await r.text(), wrong).toContain('Код не подошёл')
  }
})
test('чужая или старая отметка о входе не действует', async () => {
  expect((await ask('/', {cookie: 'vhod=1'})).status).toBe(401)
  expect((await ask('/', {cookie: await enter(), code: '1111 2222 33'})).status).toBe(401)
})
test('если код не задан или короткий, не войти никому', async () => {
  for (const code of ['', '1234', undefined as unknown as string]) {
    const r = await gate(new Request('https://put.example/?kod='), undefined, code)
    expect(r.status).toBe(503)
    expect(r.headers.get('set-cookie')).toBeNull()
  }
})
test('поисковики не запоминают ни вход, ни страницы, а вход не остаётся в запасе браузера', async () => {
  const door = await ask('/'), page = await ask('/', {cookie: await enter()})
  for (const r of [door, page]) expect(r.headers.get('x-robots-tag')).toContain('noindex')
  expect(door.headers.get('cache-control')).toBe('no-store')
})
test('значок и описание приложения открыты: браузер просит их без отметки о входе', async () => {
  for (const path of ['/ky/manifest.webmanifest', '/ky/icon-192.png', '/manifest.webmanifest', '/robots.txt', '/icon-192.png', '/icon-512.png', '/icon-maskable.png', '/icon.svg', '/apple-icon.png', '/icon-times.png', '/app-ru-times.jpg', '/ky/app-ky-qibla.jpg']) expect(passed(await ask(path)), path).toBe(true)
})
test('картинки для окна установки открыты, а всё похожее на них нет', async () => {
  for (const path of ['/app-ru-times.jpg/urok/', '/app-ru-times.html', '/app-.jpg', '/urok/app-ru-times.jpg', '/app-ru-times.jpg.txt']) expect(passed(await ask(path)), path).toBe(false)
})
test('адрес с двумя косыми чертами не уводит на чужой сайт', async () => {
  expect((await ask('//evil.example/?kod=4821739056')).headers.get('location')).toMatch(/^https:\/\/put\.example\//)
})
test('сайт нельзя встроить в чужую страницу, а файл выдать за другой', async () => {
  for (const r of [await ask('/'), await ask('/', {cookie: await enter()})]) {
    expect(r.headers.get('x-frame-options')).toBe('DENY')
    expect(r.headers.get('x-content-type-options')).toBe('nosniff')
  }
})
test('отправка кода на GitHub сама сайт не выкладывает: в такой сборке нет входа', () => {
  expect(JSON.parse(readFileSync('vercel.json', 'utf8'))).toMatchObject({git: {deploymentEnabled: false}})
})

const NOBODY = {key: '', ready: false, allowed: async () => false}
const sign = (imya: string, parol: string, pair: string | undefined = 'gost:slovo:1') => gate(new Request('https://put.example/koran/', {method: 'POST', body: new URLSearchParams({imya, parol})}), undefined, CODE, NOBODY, pair)
const see = (cookie: string, pair?: string) => gate(new Request('https://put.example/koran/', {headers: {cookie}}), undefined, CODE, NOBODY, pair)
test('вход по имени и паролю: верная пара впускает, большая буква в имени не мешает', async () => {
  for (const name of ['gost', ' Gost ']) {
    const r = await sign(name, 'slovo:1'), cookie = r.headers.get('set-cookie')!
    expect(r.status).toBe(303)
    expect(r.headers.get('location')).toBe('https://put.example/koran/')
    for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax']) expect(cookie).toContain(part)
    expect(passed(await see(cookie.split(';')[0]!, 'gost:slovo:1'))).toBe(true)
    // сменили или убрали пару: старая отметка не действует
    expect((await see(cookie.split(';')[0]!, 'gost:drugoe')).status).toBe(401)
    expect((await see(cookie.split(';')[0]!)).status).toBe(401)
  }
})
test('неверная пара не впускает, а без настройки такого входа нет', async () => {
  for (const [name, word] of [['gost', 'Slovo:1'], ['gost', ''], ['', 'slovo:1'], ['drugoi', 'slovo:1']] as const) {
    const r = await sign(name, word)
    expect(r.status).toBe(401)
    expect(r.headers.get('set-cookie')).toBeNull()
    expect(await r.text()).toContain('Имя или пароль не подошли')
  }
  const off = await gate(new Request('https://put.example/', {method: 'POST', body: new URLSearchParams({imya: '', parol: ''})}), undefined, CODE, NOBODY, '')
  expect(off.status).toBe(401)
  expect(await off.text()).not.toContain('Войти по имени и паролю')
})
test('sw.js открыт и без входа: телефон с закончившимся доступом не застревает на старой версии', async () => {
  for (const path of ['/sw.js', '/ky/sw.js']) expect(passed(await ask(path)), path).toBe(true)
})
