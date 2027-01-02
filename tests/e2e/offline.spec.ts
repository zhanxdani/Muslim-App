import {readFileSync} from 'node:fs'
import {expect, test, type BrowserContext} from '@playwright/test'
import {saved, seed} from './helpers'
import {stored} from './versions'

test.use({serviceWorkers: 'allow'})
// в каждом тесте на устройство сначала ложится весь сайт
test.describe.configure({timeout: 60_000})
const API = 'https://api.muftyat.kz/**'
const timetable = (c: BrowserContext) => c.route(API, r => r.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: readFileSync(`tests/fixtures/almaty-${r.request().url().includes('/2027/') ? 2027 : 2026}.json`, 'utf8')}))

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

test('кыргызская сборка тоже работает без сети: свой запас, свой Коран', async ({page, context}) => {
  await seed(page, {lang: 'ky'})
  await page.goto('/ky/')
  await expect(page.getByRole('navigation', {name: 'Башкы меню'})).toBeVisible()
  await stored(page, '/ky')
  expect(await page.evaluate(() => navigator.serviceWorker.ready.then(r => new URL(r.scope).pathname))).toBe('/ky/')
  await context.setOffline(true)
  await page.goto('/ky/koran/sura/?s=1')
  await expect(page.getByText('Ырайымдуу, Мээримдүү Аллахтын аты менен (баштаймын).', {exact: true})).toBeVisible()
  await page.goto('/ky/urok/intro-01/')
  await expect(page.getByRole('button', {name: 'Андан ары'})).toBeVisible()
})
