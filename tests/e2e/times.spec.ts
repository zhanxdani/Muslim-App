import {readFileSync} from 'node:fs'
import {expect, test, type Page} from '@playwright/test'
import {saved, seed} from './helpers'

// телефон в Лондоне (playwright.config.ts), город Алматы: время обязано быть по Алматы
const almaty = {id: 72, title: 'Алматы қаласы', region: 'Республикалық маңызы бар қалалар', lat: '43.238293', lng: '76.945465', tz: 5}
const at = (page: Page, iso: string) => page.clock.setFixedTime(new Date(iso))
async function service(page: Page, works = true) {
  const asked: string[] = []
  await page.route('https://api.muftyat.kz/**', r => {
    const [, year, lat, lng] = /prayer-times\/(\d+)\/([\d.]+)\/([\d.]+)$/.exec(r.request().url()) ?? []
    asked.push(year!)
    if (!works) return r.abort()
    return lat === almaty.lat && lng === almaty.lng ? r.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: readFileSync(`tests/fixtures/almaty-${year}.json`, 'utf8')}) : r.fulfill({status: 404, body: '{}'})
  })
  return asked
}
const withCity = (page: Page, p: object = {}) => seed(page, {cityId: 72, ...p})
const row = (page: Page, name: string) => page.getByRole('listitem').filter({hasText: name})

test('до намаза, шесть времён и источник', async ({page}) => {
  await at(page, '2026-12-21T08:29:00Z'); await service(page); await withCity(page)
  await page.goto('/vremya/')
  await expect(page.getByText('Алматы, 13:29')).toBeVisible()
  await expect(page.getByText('1 ч 12 мин')).toBeVisible()
  await expect(page.getByText('до намаза Аср')).toBeVisible()
  for (const [n, t] of [['Фаджр', '05:55'], ['Восход', '07:18'], ['Зухр', '11:53'], ['Аср', '14:41'], ['Магриб', '16:23'], ['Иша', '17:46']]) await expect(row(page, n!)).toContainText(t!)
  await expect(row(page, 'Аср')).toHaveAttribute('aria-current', 'time')
  await expect(page.getByText('Расписание муфтията Казахстана', {exact: true})).toBeVisible()
})
test('вечером 31 декабря виден фаджр нового года', async ({page}) => {
  await at(page, '2026-12-31T18:00:00Z')
  const asked = await service(page); await withCity(page)
  await page.goto('/vremya/')
  await expect(page.getByText('до намаза Фаджр')).toBeVisible()
  await expect(page.getByText('6 ч 59 мин')).toBeVisible()
  await expect.poll(() => [...new Set(asked)].sort()).toEqual(['2026', '2027'])
})
test('таблицы на новый год нет: фаджр рассчитан, и об этом сказано', async ({page}) => {
  await at(page, '2026-12-31T18:00:00Z'); await service(page); await withCity(page)
  await page.route('https://api.muftyat.kz/prayer-times/2027/**', r => r.abort())
  await page.goto('/vremya/')
  await expect(page.getByText('до намаза Фаджр')).toBeVisible()
  await expect(page.getByText('Расписание муфтията Казахстана. Время на завтра рассчитано, сверьтесь с мечетью', {exact: true})).toBeVisible()
})
test('после первой загрузки расписание есть без сети', async ({page}) => {
  await at(page, '2026-12-21T08:29:00Z'); await service(page); await withCity(page)
  await page.goto('/vremya/')
  await expect(page.getByText('Расписание муфтията Казахстана', {exact: true})).toBeVisible()
  await page.unroute('https://api.muftyat.kz/**'); await service(page, false)
  await at(page, '2027-01-15T03:00:00Z')
  await page.reload()
  await expect(page.getByText('Расписание муфтията Казахстана', {exact: true})).toBeVisible()
  await expect(page.getByText('Алматы, 08:00')).toBeVisible()
})
test('служба недоступна: близкое время и честная пометка, потом само обновляется', async ({page}) => {
  await at(page, '2026-12-21T08:29:00Z'); await service(page, false); await withCity(page)
  await page.goto('/vremya/')
  await expect(page.getByText('Расчёт, сверьтесь с мечетью')).toBeVisible()
  await expect(row(page, 'Аср')).toContainText(/14:4[0-2]/)
  await page.unroute('https://api.muftyat.kz/**'); await service(page)
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await expect(page.getByText('Расписание муфтията Казахстана', {exact: true})).toBeVisible()
})
test('служба молчит: расчёт виден сразу, официальное время встаёт само', async ({page}) => {
  let answer = () => {}
  const wait = new Promise<void>(r => { answer = r })
  await at(page, '2026-12-21T08:29:00Z'); await withCity(page)
  await page.route('https://api.muftyat.kz/**', async r => { await wait; await r.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: readFileSync(`tests/fixtures/almaty-${r.request().url().includes('/2026/') ? 2026 : 2027}.json`, 'utf8')}) })
  await page.goto('/vremya/')
  await expect(page.getByText('Расчёт. Уточняем по расписанию муфтията…')).toBeVisible()
  await expect(row(page, 'Аср')).toContainText(/14:4[0-2]/)
  answer()
  await expect(page.getByText('Расписание муфтията Казахстана', {exact: true})).toBeVisible()
  await expect(row(page, 'Аср')).toContainText('14:41')
})
test('город, которого нет в списке: предлагаем выбрать заново', async ({page}) => {
  await at(page, '2026-12-21T08:29:00Z'); await service(page); await seed(page, {cityId: 999999})
  await page.goto('/vremya/')
  await expect(page.getByRole('searchbox', {name: 'Город или село'})).toBeVisible()
})
test('поправка в минутах меняет время и сохраняется', async ({page}) => {
  await at(page, '2026-12-21T08:29:00Z'); await service(page); await withCity(page)
  await page.goto('/vremya/')
  await page.getByText('Поправить минуты').click()
  await page.getByRole('button', {name: 'Аср: на минуту позже'}).click()
  await page.getByRole('button', {name: 'Аср: на минуту позже'}).click()
  await expect(page.getByRole('list', {name: 'Время намаза'}).getByRole('listitem').filter({hasText: 'Аср'})).toContainText('14:43')
  await expect(page.getByText('1 ч 14 мин')).toBeVisible()
  await expect(page.getByText('Расписание муфтията Казахстана с вашей поправкой', {exact: true})).toBeVisible()
  await page.reload()
  await expect(page.getByText('1 ч 14 мин')).toBeVisible()
  expect((await saved(page)).fix).toEqual({asr: 2})
})
test('город выбирается по русскому названию', async ({page}) => {
  await at(page, '2026-12-21T08:29:00Z'); await service(page, false); await seed(page, {})
  await page.goto('/vremya/')
  await page.getByRole('searchbox', {name: 'Город или село'}).fill('усть-каменогорск')
  await page.getByRole('button', {name: /Усть-Каменогорск/}).click()
  await expect(page.getByText('Усть-Каменогорск, 13:29')).toBeVisible()
  expect((await saved(page)).cityId).toBe(30)
  await page.getByRole('button', {name: 'Сменить город'}).click()
  await expect(page.getByRole('searchbox')).toBeFocused()
  await page.getByRole('searchbox').fill('ъъъ')
  await expect(page.getByText('Ничего не нашлось')).toBeVisible()
})
test('город задаётся при первом запуске', async ({page}) => {
  await at(page, '2026-12-21T08:29:00Z'); await service(page)
  await page.goto('/start/')
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Где вы живёте?')
  await page.getByRole('searchbox').fill('алматы')
  await page.getByRole('button', {name: /^Алматы/}).first().click()
  await page.getByRole('button', {name: 'Недавно в исламе'}).click()
  await page.getByRole('button', {name: /Лёгкий/}).click()
  await expect(page).toHaveURL('/')
  await expect(page.getByText('Аср через 1 ч 12 мин', {exact: true})).toBeVisible()
})
test('спокойный вид: сверху крупно время до намаза', async ({page}) => {
  await at(page, '2026-12-21T08:29:00Z'); await service(page); await withCity(page, {look: 'calm'})
  await page.goto('/')
  await expect(page.getByText('1 ч 12 мин', {exact: true})).toBeVisible()
  await expect(page.getByText('до намаза Аср', {exact: true})).toBeVisible()
  await expect(page.getByText('Аср через 1 ч 12 мин')).toBeHidden()
  await page.getByRole('link', {name: 'Время намаза'}).click()
  await expect(page).toHaveURL('/vremya/')
  await expect(page.getByRole('img', {name: /Дуга дня/})).toBeVisible()
})
test('чужие точные координаты никуда не уходят: запрос только по городу из списка', async ({page}) => {
  const urls: string[] = []
  page.on('request', r => { if (!r.url().startsWith('http://localhost')) urls.push(r.url()) })
  await at(page, '2026-12-21T08:29:00Z'); await service(page); await withCity(page)
  await page.goto('/vremya/')
  await expect(page.getByText('Расписание муфтията Казахстана', {exact: true})).toBeVisible()
  expect(new Set(urls)).toEqual(new Set([2026, 2027].map(y => `https://api.muftyat.kz/prayer-times/${y}/${almaty.lat}/${almaty.lng}`)))
})
