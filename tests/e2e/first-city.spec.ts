import {expect, test, type Page} from '@playwright/test'
import {t as ky} from '../../src/i18n/ky'
import {LOOKS, saved, seed} from './helpers'

// город спрашивают первым: без него нет ни времени намаза, ни киблы
test.use({timezoneId: 'Asia/Bishkek', viewport: {width: 390, height: 844}})
test.beforeEach(async ({page}) => {
  await page.clock.setFixedTime(new Date('2026-12-21T08:29:00Z'))
  await page.route('**/api/times-kg?*', r => r.abort())
})
const title = (page: Page) => page.getByRole('heading', {level: 1}), card = (page: Page) => page.getByRole('region', {name: 'Где вы живёте?'})

test('новый человек: город угадан по часам телефона, одно касание, и видно ближайший намаз', async ({page}) => {
  await page.goto('/')
  await expect(page).toHaveURL('/start/')
  await expect(title(page)).toHaveText('Где вы живёте?')
  await expect(page.getByText('Вопрос 1 из 3')).toBeVisible()
  await expect(page.getByText('Подходит по вашим часам:')).toBeVisible()
  await expect(page.getByRole('button', {name: 'Бишкек', exact: true})).toHaveCount(1)
  await page.getByRole('button', {name: 'Бишкек', exact: true}).click()
  await expect(title(page)).toHaveText('Что вам ближе?')
  await expect(page.locator('.picked')).toHaveText(/^Бишкек\s*Аср в 1\d:\d\d, через/)
  expect(await saved(page)).toMatchObject({cityId: 20001, met: false})
  await page.getByRole('button', {name: 'Недавно в исламе'}).click()
  await page.getByRole('button', {name: /Лёгкий/}).click()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('link', {name: /^Аср в 1\d:\d\d/})).toBeVisible()
  await expect(card(page)).toHaveCount(0)
})
test('ответ можно поменять: «Назад» возвращает к прошлому вопросу', async ({page}) => {
  await page.goto('/start/')
  await page.getByRole('button', {name: 'Ош', exact: true}).click()
  await expect(page.locator('.picked')).toContainText('Ош')
  await page.getByRole('button', {name: 'Назад'}).click()
  await expect(title(page)).toHaveText('Где вы живёте?')
  await expect(title(page)).toBeFocused()
  await page.getByText('Другие города и страны').click()
  await page.getByRole('button', {name: 'Берлин', exact: true}).click()
  await expect(page.locator('.picked')).toContainText('Берлин')
  await expect.poll(async () => (await saved(page)).cityId).toBe(102950159)
})
test('город пропустили: больше не спрашиваем, кнопка «Выбрать город» остаётся', async ({page}) => {
  await page.goto('/start/')
  for (let i = 0; i < 3; i++) { await page.getByRole('button', {name: 'Пропустить'}).click(); if (i < 2) await expect(page.getByText(`Вопрос ${i + 2} из 3`)).toBeVisible() }
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('link', {name: 'Выбрать город'})).toBeVisible()
  await expect(card(page)).toHaveCount(0)
})
test('весь первый вопрос виден без прокрутки', async ({page}) => {
  for (const url of ['/start/', '/ky/start/']) {
    await page.goto(url)
    await expect(page.locator('.guess')).toBeVisible()
    await page.evaluate(() => document.fonts.ready.then(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))))
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), url).toBe(0)
  }
})
for (const look of LOOKS) test(`вошёл в аккаунт с нового телефона: главная сама спрашивает город, ${look}`, async ({page}) => {
  await seed(page, {look, xp: 40, done: {'intro-01': '2026-12-20'}})
  await page.goto('/')
  await expect(card(page)).toContainText('Покажем время намаза и сторону киблы.')
  await card(page).getByRole('button', {name: 'Бишкек', exact: true}).click()
  const now = page.locator('a.city-ask')
  await expect(now).toBeFocused()
  await expect(now).toHaveAccessibleName(/^Бишкек\s*Аср в 1\d:\d\d/)
  expect((await saved(page)).cityId).toBe(20001)
  await page.reload()
  await expect(page.locator('.city-ask')).toHaveCount(0)
})
test('карточку о городе можно убрать, и она не возвращается', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  await expect(card(page).getByRole('link', {name: 'Другой город'})).toHaveAttribute('href', '/vremya/')
  await card(page).getByRole('button', {name: 'Не сейчас'}).click()
  await expect(card(page)).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('link', {name: 'Выбрать город'})).toBeVisible()
  await expect(card(page)).toHaveCount(0)
})
test('город уже выбран на странице «Время»: второй раз не спрашиваем', async ({page}) => {
  await page.goto('/vremya/')
  await page.getByRole('button', {name: 'Ош', exact: true}).click()
  await expect(page.getByText('Ош, 14:29')).toBeVisible()
  await page.goto('/')
  await expect(page).toHaveURL('/start/')
  await expect(title(page)).toHaveText('Что вам ближе?')
  await expect(page.getByText('Вопрос 1 из 2')).toBeVisible()
  await expect(page.getByRole('button', {name: 'Назад'})).toHaveCount(0)
})
test('большой список не загрузился: город под рукой всё равно выбирается', async ({page}) => {
  // список лежит отдельным файлом, в нём есть Гвадалахара
  await page.route('**/_next/static/**/*.js', async r => { const got = await r.fetch(), text = await got.text(); return text.includes('Гвадалахара') ? r.abort() : r.fulfill({response: got, body: text}) })
  await page.goto('/start/')
  await expect(page.getByText('Не получилось загрузить список.')).toBeVisible()
  await page.getByRole('button', {name: 'Ош', exact: true}).click()
  await expect(page.locator('.picked')).toContainText('Ош')
})
test('по-кыргызски', async ({page}) => {
  await page.goto('/ky/start/')
  await expect(title(page)).toHaveText(ky.city.title)
  await page.getByRole('button', {name: 'Бишкек', exact: true}).click()
  await expect(title(page)).toHaveText(ky.start.who.title)
  await expect(page.locator('.picked')).toContainText('Бишкек')
})
test.describe('часы ни о чём не говорят', () => {
  test.use({timezoneId: 'UTC'})
  test('догадки нет, остальное на месте', async ({page}) => {
    await page.goto('/start/')
    await expect(page.getByRole('button', {name: 'Бишкек', exact: true})).toBeVisible()
    await expect(page.locator('.guess')).toHaveCount(0)
  })
})
