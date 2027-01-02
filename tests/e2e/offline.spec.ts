import {cpSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs'
import {createServer} from 'node:http'
import type {AddressInfo} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {expect, test, type BrowserContext, type Page} from '@playwright/test'
import handler from 'serve-handler'
import {saved, seed} from './helpers'

test.use({serviceWorkers: 'allow'})
// в каждом тесте на устройство сначала ложится весь сайт
test.describe.configure({timeout: 60_000})
const API = 'https://api.muftyat.kz/**'
const timetable = (c: BrowserContext) => c.route(API, r => r.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: readFileSync(`tests/fixtures/almaty-${r.request().url().includes('/2027/') ? 2027 : 2026}.json`, 'utf8')}))
/** Сайт целиком лежит на устройстве. */
const stored = (page: Page) => page.evaluate(() => navigator.serviceWorker.ready.then(r => new Promise<void>(done => { const w = r.active!; if (w.state === 'activated') done(); else w.addEventListener('statechange', () => w.state === 'activated' && done()) })))

test('после первого открытия без сети работают уроки, намаз и время', async ({page, context}) => {
  await page.clock.setFixedTime(new Date('2026-12-21T08:29:00Z'))
  await timetable(context)
  await seed(page, {cityId: 72, sex: 'male'})
  await page.goto('/')
  await expect(page.getByRole('checkbox', {name: /^Аср\s*14:41/})).toBeVisible()
  await stored(page)
  await context.unroute(API)
  await context.setOffline(true)

  await page.goto('/vremya/')
  await expect(page.getByText('Расписание муфтията Казахстана', {exact: true})).toBeVisible()
  await page.getByRole('link', {name: 'Намаз'}).click()
  await page.getByRole('link', {name: /Фаджр/}).click()
  await expect(page.getByRole('img', {name: 'Начальный такбир, для мужчин'})).toBeVisible()
  // адрес с запросом остаётся в истории браузера, по нему возвращаются
  await page.goto('/enciklopediya/?q=кибла')
  await expect(page.getByRole('searchbox')).toHaveValue('кибла')
  await page.getByRole('main').getByRole('link').first().click()
  await expect(page.getByRole('heading', {level: 1, name: 'Кибла'})).toBeVisible()
  await page.goto('/ramadan/?q=укол')
  await expect(page.getByRole('searchbox')).toHaveValue('укол')
  await expect(page.getByText('Сухур до')).toBeVisible()
  await page.goto('/kibla/')
  await expect(page.getByText('Кибла: запад, ближе к югу, 247°')).toBeVisible()
  // объёмная модель тоже лежит в запасе: без сети она оживает
  await page.goto('/vblizi/#mosque')
  await expect(page.locator('.stage[data-state=live]')).toHaveAttribute('data-model', 'mosque')
  await page.goto('/zakyat/')
  await page.getByLabel('Деньги', {exact: true}).fill('4200000')
  await expect(page.locator('.zak-sum')).toContainText('105 000')
  await page.goto('/urok/purity-02/')
  await expect(page.getByRole('heading', {level: 2}).first()).toBeVisible()
  await page.getByRole('button', {name: 'Дальше'}).click()
  expect((await saved(page)).at['purity-02']).toBe(1)
  // город можно сменить и без сети: список уже на устройстве, время считается
  await page.goto('/vremya/')
  await page.getByRole('button', {name: 'Сменить город'}).click()
  await page.getByRole('searchbox').fill('Астана')
  await page.getByRole('button', {name: /^Астана/}).first().click()
  await expect(page.getByText('Расчёт, сверьтесь с мечетью')).toBeVisible()
  // и город на другом краю света, и карта до Мекки от него
  await page.getByRole('button', {name: 'Сменить город'}).click()
  await page.getByRole('button', {name: 'Берлин', exact: true}).click()
  await expect(page.getByText('Берлин, 09:29')).toBeVisible()
  await page.goto('/kibla/')
  await expect(page.getByText('Кибла: юго-восток, 137°')).toBeVisible()
  await expect(page.locator('.qib-map .soil')).toBeAttached()
})

test('без сети Коран открывается целиком, и та сура, которую ещё не открывали', async ({page, context}) => {
  await seed(page, {})
  await page.goto('/')
  await stored(page)
  await context.setOffline(true)
  await page.goto('/koran/')
  await page.getByRole('link', {name: /Аль-Кахф/}).click()
  await expect(page.getByRole('article', {name: 'Аят 1', exact: true})).toBeVisible()
  await page.goto('/koran/sura/?s=2&a=255')
  await expect(page.getByRole('article', {name: 'Аят 255'})).toBeInViewport()
})

test('новая версия: «Обновить» на экранах с меню, урок не прерывается', async ({page}) => {
  const dir = mkdtempSync(join(tmpdir(), 'put-')), index = join(dir, 'index.html'), sw = join(dir, 'sw.js')
  cpSync('out', dir, {recursive: true})
  const server = createServer((q, s) => handler(q, s, {public: dir, trailingSlash: true, cleanUrls: true})).listen(0)
  const base = `http://localhost:${(server.address() as AddressInfo).port}`
  try {
    await seed(page, {})
    let loads = 0
    page.on('load', () => loads++)
    await page.goto(`${base}/urok/purity-02/`)
    await stored(page)
    await page.waitForTimeout(300)
    expect(loads, 'первая установка не перезагружает страницу').toBe(1)

    writeFileSync(index, readFileSync(index, 'utf8').replace('<html ', '<html data-version="2" '))
    const old = readFileSync(sw, 'utf8'), fresh = old.replace(/(url:"index\.html",revision:")\w+|("url":"index\.html","revision":")\w+/, '$1$2new')
    expect(fresh).not.toBe(old)
    writeFileSync(sw, fresh)
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r!.update()))
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => !!r!.waiting))).toBe(true)
    await expect(page.getByRole('button', {name: 'Обновить'})).toHaveCount(0)
    expect(loads).toBe(1)

    await page.getByRole('link', {name: 'Закрыть урок'}).click()
    await expect(page.getByText('Есть новая версия')).toBeVisible()
    // метка на <html>: заголовок не годится, его программа при запуске пишет заново
    const version = page.locator('html[data-version="2"]')
    await expect(version).toHaveCount(0)
    await page.getByRole('button', {name: 'Обновить'}).click()
    await expect(version).toHaveCount(1)
    await expect.poll(() => loads).toBe(2)
    await page.waitForTimeout(300)
    expect(loads, 'перезагрузка ровно одна').toBe(2)
    await expect(page.getByText('Есть новая версия')).toHaveCount(0)
  } finally { server.close() }
})

test('кыргызская сборка тоже работает без сети: свой запас, свой Коран', async ({page, context}) => {
  await seed(page, {lang: 'ky'})
  await page.goto('/ky/')
  await expect(page.getByRole('navigation', {name: 'Башкы меню'})).toBeVisible()
  await stored(page)
  expect(await page.evaluate(() => navigator.serviceWorker.ready.then(r => new URL(r.scope).pathname))).toBe('/ky/')
  await context.setOffline(true)
  await page.goto('/ky/koran/sura/?s=1')
  await expect(page.getByText('Ырайымдуу, Мээримдүү Аллахтын аты менен (баштаймын).', {exact: true})).toBeVisible()
  await page.goto('/ky/urok/intro-01/')
  await expect(page.getByRole('button', {name: 'Андан ары'})).toBeVisible()
})
