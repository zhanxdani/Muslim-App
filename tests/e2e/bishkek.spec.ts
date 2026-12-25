import {expect, test, type Page} from '@playwright/test'
import {saved, seed} from './helpers'

// официальное расписание муфтията Кыргызстана для Бишкека на 22 сентября 2026: 05:13 06:48 12:55 17:12 19:07 20:24
const at = (page: Page, iso: string) => page.clock.setFixedTime(new Date(iso))
const row = (page: Page, name: string) => page.locator('.times-list').getByRole('listitem').filter({hasText: name})
const minutes = (s: string) => Number(s.slice(-5, -3)) * 60 + Number(s.slice(-2))
async function asked(page: Page) {
  const urls: string[] = []
  await page.route('https://api.muftyat.kz/**', r => { urls.push(r.request().url()); return r.abort() })
  return urls
}

test('первый выбор города: Бишкек стоит первым, время идёт по Бишкеку и по способу муфтията Кыргызстана', async ({page}) => {
  await at(page, '2026-09-22T05:00:00Z')
  const urls = await asked(page); await seed(page, {})
  await page.goto('/vremya/')
  const often = page.getByRole('list', {name: 'Крупные города'}).getByRole('button')
  await expect(often.first()).toHaveText('Бишкек')
  await expect(often.nth(1)).toHaveText('Ош')
  await often.first().click()
  await expect(page.getByText('Бишкек, 11:00')).toBeVisible()
  await expect(page.getByText('до намаза Зухр')).toBeVisible()
  for (const [name, official] of [['Фаджр', '05:13'], ['Восход', '06:48'], ['Зухр', '12:55'], ['Аср', '17:12'], ['Магриб', '19:07'], ['Иша', '20:24']] as const) {
    const shown = (await row(page, name).innerText()).trim()
    expect(Math.abs(minutes(shown) - minutes(official)), `${name}: ${shown}`).toBeLessThanOrEqual(2)
  }
  await expect(page.getByRole('status').filter({hasText: 'муфтията Кыргызстана'})).toContainText('Сверьтесь с мечетью')
  expect((await saved(page)).cityId).toBe(20001)
  expect(urls, 'казахстанскую службу о Бишкеке не спрашиваем').toEqual([])
})
test('город Кыргызстана находится поиском, в том числе по прежнему названию', async ({page}) => {
  await seed(page, {})
  await page.goto('/vremya/')
  await page.getByLabel('Город или село').fill('джалал')
  await expect(page.locator('.city .rows button').first()).toContainText('Манас')
  await page.getByLabel('Город или село').fill('каракол')
  await expect(page.locator('.city .rows button').first()).toContainText('Иссык-Кульская область')
})
test('способ расчёта можно выбрать самому, выбор запоминается', async ({page}) => {
  await at(page, '2026-09-22T05:00:00Z')
  await asked(page); await seed(page, {cityId: 20001})
  await page.goto('/vremya/')
  const isha = async () => minutes((await row(page, 'Иша').innerText()).trim()), asr = async () => minutes((await row(page, 'Аср').innerText()).trim())
  const kgIsha = await isha(), hanafiAsr = await asr()
  await page.getByText('Как считать время').click()
  await expect(page.getByRole('radio', {name: /По городу/})).toBeChecked()
  await page.getByRole('radio', {name: /Всемирная исламская лига/}).check()
  await expect.poll(isha).toBeGreaterThan(kgIsha)
  await expect(page.getByRole('status').filter({hasText: 'Всемирной исламской лиги'})).toBeVisible()
  await page.getByRole('radio', {name: /другим мазхабам/}).check()
  await expect.poll(asr).toBeLessThan(hanafiAsr - 40)
  expect(await saved(page)).toMatchObject({method: 'mwl', asr: 'other'})
  await page.reload()
  await expect.poll(asr).toBeLessThan(hanafiAsr - 40)
  await page.getByText('Как считать время').click()
  await expect(page.getByRole('radio', {name: /Всемирная исламская лига/})).toBeChecked()
})
test('в Алматы при своём способе расчёта готовое расписание ДУМК не подставляется', async ({page}) => {
  await at(page, '2026-12-21T08:29:00Z')
  await asked(page); await seed(page, {cityId: 72, method: 'kg'})
  await page.goto('/vremya/')
  await expect(page.getByText('Алматы, 13:29')).toBeVisible()
  await expect(page.getByRole('status').filter({hasText: 'муфтията Кыргызстана'})).toBeVisible()
  await expect(page.getByText('Расписание ДУМК', {exact: true})).toHaveCount(0)
})
