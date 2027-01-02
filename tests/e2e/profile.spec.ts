import {readFileSync} from 'node:fs'
import {expect, test, type Page} from '@playwright/test'
import {LOOKS, saved, seed} from './helpers'

const NOW = new Date('2026-12-22T10:00:00Z')
const lessons = (n: number) => Object.fromEntries(Array.from({length: n}, (_, i) => [`x-${i}`, '2026-12-20']))
// содержимое, а не путь: при языке системы C Chromium не открывает файлы с кириллицей в пути
const choose = (page: Page, text: string) => page.getByLabel('Загрузить из файла').setInputFiles({name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(text)})
test.beforeEach(({page}) => page.clock.setFixedTime(NOW))

for (const look of LOOKS)
  test(`уровень, опыт и серия видны в обоих видах: ${look}`, async ({page}) => {
    await seed(page, {look, xp: 70, days: ['2026-12-21', '2026-12-22'], done: lessons(7)})
    await page.goto('/profil/')
    await expect(page.getByRole('region', {name: 'Ученик'})).toContainText('До звания «Знающий основы» ещё 23 урока')
    await expect(page.getByRole('progressbar', {name: 'Уровень 3: 70 из 120 опыта'})).toBeVisible()
    await expect(page.getByRole('main')).toContainText('2 дня подряд')
  })
test('первый и последний уровень', async ({page}) => {
  await seed(page, {})
  await page.goto('/profil/')
  await expect(page.getByRole('region', {name: 'Интересующийся'})).toContainText('До звания «Ученик» ещё 7 уроков')
  await page.evaluate(d => localStorage.setItem('put.v1', JSON.stringify({met: true, done: d})), lessons(30))
  await page.reload()
  await expect(page.getByRole('region', {name: 'Знающий основы'})).not.toContainText('До звания')
})
// палец уже опустился на карточку, а она уехала: нажатие пропадает
for (const url of ['/profil/', '/ky/profil/']) test(`сайт открыли на профиле: карточки не сдвигаются под пальцем, ${url}`, async ({page}) => {
  await page.addInitScript(() => {
    const w = window as unknown as {tops: number[][]}, shot = () => {
      const at = ['.study', '.awards', '.install-link'].map(e => Math.round(document.querySelector(e)?.getBoundingClientRect().top ?? 0))
      if (at.every(Boolean)) w.tops.push(at)
      requestAnimationFrame(shot)
    }
    w.tops = []
    requestAnimationFrame(shot)
  })
  await seed(page, {done: {'intro-01': '2026-12-20'}, lang: url === '/profil/' ? 'ru' : 'ky'})
  await page.goto(url)
  await expect(page.locator('.marks input').first()).toBeEnabled()
  await page.waitForTimeout(500)
  const tops = await page.evaluate(() => (window as unknown as {tops: number[][]}).tops)
  for (const i of [0, 1, 2]) { const at = tops.map(x => x[i]!); expect(Math.max(...at) - Math.min(...at)).toBeLessThanOrEqual(2) }
})
test('отметки намаза за сегодня и вчера, опыта за них нет', async ({page}) => {
  await seed(page, {xp: 10})
  await page.goto('/profil/')
  const today = page.getByRole('group', {name: 'Сегодня'}), yesterday = page.getByRole('group', {name: 'Вчера'})
  await expect(today.getByRole('checkbox')).toHaveCount(5)
  await today.getByRole('checkbox', {name: 'Фаджр'}).check()
  await yesterday.getByRole('checkbox', {name: 'Иша'}).check()
  expect(await saved(page)).toMatchObject({xp: 10, prayers: {'2026-12-22': ['fajr'], '2026-12-21': ['isha']}})
  await expect(page.getByText(/саваб/)).toHaveCount(0)
  await page.reload()
  await expect(today.getByRole('checkbox', {name: 'Фаджр'})).toBeChecked()
  await today.getByRole('checkbox', {name: 'Фаджр'}).uncheck()
  expect((await saved(page)).prayers).toEqual({'2026-12-21': ['isha']})
})
test('вкладка пролежала ночь: «сегодня» это уже новый день', async ({page}) => {
  await seed(page, {prayers: {'2026-12-22': ['isha']}})
  await page.goto('/profil/')
  await expect(page.getByRole('group', {name: 'Сегодня'}).getByRole('checkbox', {name: 'Иша'})).toBeChecked()
  await page.clock.setFixedTime(new Date('2026-12-23T06:00:00Z'))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.getByRole('group', {name: 'Сегодня'}).getByRole('checkbox', {name: 'Иша'})).not.toBeChecked()
  await expect(page.getByRole('group', {name: 'Вчера'}).getByRole('checkbox', {name: 'Иша'})).toBeChecked()
})
test('прогресс сохраняется в файл и загружается в чистом браузере', async ({page, browser, baseURL}) => {
  await seed(page, {look: 'calm', xp: 120, done: lessons(12), days: ['2026-12-22'], cityId: 72})
  await page.goto('/profil/')
  await expect(page.getByText(/Без аккаунта прогресс хранится только в этом браузере/)).toBeVisible()
  const wait = page.waitForEvent('download')
  await page.getByRole('button', {name: 'Сохранить в файл'}).click()
  const file = await wait
  expect(file.suggestedFilename()).toBe('put-2026-12-22.json')
  const text = readFileSync(await file.path(), 'utf8')
  expect(JSON.parse(text).xp).toBe(120)

  const clean = await browser.newPage({baseURL})
  await clean.goto('/profil/')
  const before = await saved(clean)
  await choose(clean, text)
  await expect(clean.getByRole('alertdialog')).toContainText('12 уроков, 120 опыта')
  await clean.getByRole('button', {name: 'Отмена'}).click()
  expect(await saved(clean)).toEqual(before)
  await choose(clean, text)
  await clean.getByRole('button', {name: 'Заменить'}).click()
  await expect(clean.getByText('Прогресс загружен')).toBeVisible()
  await expect(clean.locator('html')).toHaveAttribute('data-look', 'calm')
  expect(await saved(clean)).toEqual(JSON.parse(text))
  await clean.close()
})
test('чужой или битый файл: понятная ошибка, прежний прогресс на месте', async ({page}) => {
  await seed(page, {xp: 50, done: lessons(5)})
  await page.goto('/profil/')
  const before = await saved(page), full = {v: 1, done: {}, tests: {}, at: {}, xp: 0, days: [], prayers: {}, look: 'calm', sex: null, start: null, met: true, cityId: null, fix: {}, scale: 1}
  for (const text of ['{"v":1', '{"name":"чужой"}', '', '[]', '{"v":2}', 'null']) {
    await choose(page, text)
    await expect(page.getByText('Это не файл прогресса или он повреждён. Ваш прогресс не изменился.')).toBeVisible()
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    expect(await saved(page)).toEqual(before)
    // хороший файл убирает сообщение, иначе следующий круг проверил бы старое
    await choose(page, JSON.stringify({...full, xp: 1}))
    await expect(page.getByText('Это не файл прогресса')).toHaveCount(0)
    await page.getByRole('button', {name: 'Отмена'}).click()
  }
})
test('размер текста меняется на трёх шагах и остаётся после перезагрузки', async ({page}) => {
  await seed(page, {})
  await page.goto('/profil/')
  const size = () => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))
  for (const [name, px] of [['Крупный', 18.4], ['Очень крупный', 20.8], ['Обычный', 16]] as const) {
    await page.getByRole('radio', {name, exact: true}).check()
    expect(await size()).toBeCloseTo(px, 1)
  }
  await page.getByRole('radio', {name: 'Очень крупный'}).check()
  await page.reload()
  expect(await size()).toBeCloseTo(20.8, 1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
