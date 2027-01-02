import {createHmac, randomBytes} from 'node:crypto'
import {readdirSync, readFileSync} from 'node:fs'
import {expect, test} from '@playwright/test'
import {stored} from '../e2e/versions'
const code = process.env.GATE_CODE!

test('без кода не открывается ни один файл сайта', async ({request}) => {
  const files = readdirSync('out', {recursive: true, withFileTypes: true}).filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`.slice('out'.length))
  expect(files.length).toBeGreaterThan(100)
  const seen: string[] = []
  for (let i = 0; i < files.length; i += 20) {
    await Promise.all(files.slice(i, i + 20).map(async f => { const r = await request.get(encodeURI(f)); if (r.ok()) seen.push(f) }))
  }
  // значок и описание приложения, свои у каждого языка: браузер просит их без отметки о входе, религиозных текстов в них нет
  const open = [...['ru', 'ky'].flatMap(l => ['times', 'qibla', 'me', 'wide'].map(x => `/app-${l}-${x}.jpg`)), ...['times', 'quran', 'prayer', 'dua'].map(x => `/icon-${x}.png`), '/apple-icon.png', '/icon-192.png', '/icon-512.png', '/icon-maskable.png', '/icon.svg', '/manifest.webmanifest', '/robots.txt', '/sw.js']
  // sw.js нужен телефону с закончившимся доступом, чтобы не застрять на старой версии: ни текстов, ни адресов страниц в нём нет
  for (const f of ['out/sw.js', 'out/ky/sw.js']) expect(readFileSync(f, 'utf8')).not.toMatch(/[а-яё]|index\.html"|urok\/[a-z]/i)
  expect(seen.sort()).toEqual([...open, ...open.map(f => `/ky${f}`)].sort())
})
test('ссылка из приглашения: вход, урок, потом работа без сети', async ({page, context}) => {
  await page.goto(`/?kod=${code}`)
  await expect(page).toHaveURL(/\/(start\/)?$/)
  expect(page.url()).not.toContain('kod')
  await page.goto('/urok/purity-01/')
  await expect(page.getByRole('heading', {level: 1, name: 'Зачем нужна чистота'})).toBeVisible()
  await stored(page)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), {timeout: 30_000}).toBe(true)
  await context.setOffline(true)
  await page.goto('/namaz/fajr/')
  await expect(page.getByText('Начальный такбир')).toBeVisible()
})
test('код руками: неверный не подходит, верный с пробелами впускает туда, куда шли', async ({page}) => {
  await page.goto('/urok/purity-02/')
  await page.getByLabel('Код из приглашения').fill('0000000000')
  await page.getByRole('button', {name: 'Войти'}).click()
  await expect(page.getByRole('status')).toContainText('Код не подошёл')
  await page.getByLabel('Код из приглашения').fill(code.replace(/(....)(....)(..)/, '$1 $2 $3'))
  await page.getByRole('button', {name: 'Войти'}).click()
  await expect(page).toHaveURL(/\/urok\/purity-02\/$/)
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Четыре обязательных действия омовения')
})
test('несуществующая страница после входа: понятный ответ, а не вход', async ({page}) => {
  await page.goto(`/?kod=${code}`)
  const r = await page.goto('/takoy-net/')
  expect(r!.status()).toBe(404)
  await expect(page.getByText('Закрытый показ')).toHaveCount(0)
})
test('аккаунты закрыты тем же входом, а внутри работают', async ({page, request}) => {
  const hex = () => randomBytes(32).toString('hex'), id = hex(), auth = hex()
  const outside = await request.post('/api/account', {data: {op: 'load', id, auth}})
  expect(outside.status()).toBe(401)
  expect(await outside.text()).toContain('Закрытый показ')
  await page.goto(`/?kod=${code}`)
  const ask = (body: object) => page.evaluate(async body => { const r = await fetch('/api/account', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)}); return {status: r.status, ...(await r.json()) as object} }, body)
  expect(await ask({op: 'create', id, auth, box: 'AAAA'})).toEqual({status: 201, rev: 1})
  expect(await ask({op: 'create', id, auth, box: 'CCCC'})).toEqual({status: 409, error: 'taken'})
  expect(await ask({op: 'save', id, auth, rev: 1, box: 'BBBB'})).toEqual({status: 200, rev: 2})
  expect(await ask({op: 'save', id, auth, rev: 1, box: 'CCCC'})).toEqual({status: 409, error: 'stale', rev: 2, box: 'BBBB'})
  expect(await ask({op: 'load', id, auth: hex()})).toEqual({status: 401, error: 'denied'})
  expect(await ask({op: 'load', id, auth})).toEqual({status: 200, rev: 2, box: 'BBBB'})
  expect(await ask({op: 'remove', id, auth})).toEqual({status: 200})
  expect(await ask({op: 'load', id, auth})).toEqual({status: 401, error: 'denied'})
})
test('расписание муфтията закрыто тем же входом, а внутри отдаёт год', async ({page, request}) => {
  expect((await request.get('/api/times-kg?id=1&year=2026')).status()).toBe(401)
  await page.goto(`/?kod=${code}`)
  const got = await page.evaluate(async () => { const r = await fetch('/api/times-kg?id=1&year=2026'); return {status: r.status, days: ((await r.json()) as {result: {Date: string; maghrib: string}[]}).result} })
  expect(got.status).toBe(200)
  expect(got.days).toHaveLength(365)
  expect(got.days.find(d => d.Date === '2026-09-22')!.maghrib).toBe('19:07')
  expect(await page.evaluate(async () => (await fetch('/api/times-kg?id=1&year=1999')).status)).toBe(400)
})
test('кыргызская сборка закрыта тем же входом, а внутри отвечает по-кыргызски', async ({page, request}) => {
  expect((await request.get('/ky/')).status()).toBe(401)
  expect((await request.get('/ky/koran/text/1.json')).status()).toBe(401)
  expect((await request.get('/ky/manifest.webmanifest')).status()).toBe(200)
  await page.goto(`/?kod=${code}`)
  await page.goto('/ky/')
  await expect(page.getByRole('navigation', {name: 'Башкы меню'})).toBeVisible()
  const lost = await page.goto('/ky/munday-jok/')
  expect(lost!.status()).toBe(404)
  await expect(page.getByRole('heading', {name: 'Мындай барак жок'})).toBeVisible()
  const {routes} = JSON.parse(readFileSync('.vercel/output/config.json', 'utf8')) as {routes: {src?: string; dest?: string; status?: number}[]}
  const own = routes.find(r => r.dest === '/ky/404.html')!
  expect(routes.indexOf(own)).toBeLessThan(routes.findIndex(r => r.dest === '/404.html'))
  for (const path of ['/ky', '/ky/', '/ky/munday-jok/']) expect(path).toMatch(new RegExp(own.src!))
  for (const path of ['/kyrgyz/', '/koran/']) expect(path).not.toMatch(new RegExp(own.src!))
})
test('косая черта в конце добавляется только к своим адресам', () => {
  const {routes} = JSON.parse(readFileSync('.vercel/output/config.json', 'utf8')) as {routes: {src?: string; status?: number}[]}
  const slash = new RegExp(routes.find(r => r.status === 308)!.src!)
  for (const path of ['/koran', '/urok/purity-01']) expect(path).toMatch(slash)
  for (const path of ['//evil.example/x', '/\\evil/x', '/\\\\evil/x', '/koran/']) expect(path).not.toMatch(slash)
})
test('просьба о доступе: ждёт, владелец разрешает в Telegram, сайт открывается сам', async ({page, context, request}) => {
  test.skip(!!process.env.GATE_URL, 'на живом сайте запрос ушёл бы владельцу')
  await page.goto('/koran/')
  await page.getByLabel('Нет кода? Как вас зовут?').fill('Айбек')
  await page.getByRole('button', {name: 'Попросить доступ'}).click()
  await expect(page.getByText(/Запрос № \d{4} отправлен/)).toBeVisible()
  await page.reload()
  await expect(page.getByText(/Запрос № \d{4} отправлен/)).toBeVisible()
  expect((await page.request.get('/koran/')).status()).toBe(401)
  const id = (await context.cookies()).find(c => c.name === 'zapros')!.value.split('.')[0]
  const hook = createHmac('sha256', 'k'.repeat(64)).update('put-hook').digest('hex')
  const press = (from: number) => request.post('/api/telegram', {headers: {'x-telegram-bot-api-secret-token': hook}, data: {callback_query: {id: 'q', data: `yes:${id}`, from: {id: from}}}})
  await press(2)
  await page.getByRole('button', {name: 'Проверить ответ'}).click()
  await expect(page.getByText(/Запрос № \d{4} отправлен/)).toBeVisible()
  await press(1)
  await expect(page.getByRole('heading', {name: 'Закрытый показ'})).toHaveCount(0, {timeout: 15_000})
  expect((await page.request.get('/koran/')).status()).toBe(200)
})
test('вход по имени и паролю открывает ту страницу, на которую пришли', async ({page}) => {
  test.skip(!!process.env.GATE_URL, 'на живом сайте пара своя')
  await page.goto('/koran/')
  await page.getByText('Войти по имени и паролю').click()
  const go = async (word: string) => { await page.getByLabel('Имя', {exact: true}).fill('Proba'); await page.getByLabel('Пароль').fill(word); await page.getByRole('button', {name: 'Войти с паролем'}).click() }
  await go('ne tot')
  await expect(page.getByText('Имя или пароль не подошли')).toBeVisible()
  await page.getByText('Войти по имени и паролю').click()
  await go('parol 1')
  await expect(page.getByRole('heading', {name: 'Закрытый показ'})).toHaveCount(0)
  expect((await page.request.get('/koran/')).status()).toBe(200)
})
