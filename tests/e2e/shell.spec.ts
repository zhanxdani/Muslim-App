import {expect, test} from '@playwright/test'
import {seed} from './helpers'

test('меню из шести пунктов, текущий отмечен', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  const nav = page.getByRole('navigation', {name: 'Главное меню'})
  await expect(nav.getByRole('link')).toHaveText(['Сегодня', 'Путь', 'Намаз', 'Коран', 'Статьи', 'Профиль'])
  await expect(nav.getByRole('link', {name: 'Сегодня'})).toHaveAttribute('aria-current', 'page')
  await nav.getByRole('link', {name: 'Профиль'}).click()
  await expect(page).toHaveURL(/\/profil\/$/)
  await expect(nav.getByRole('link', {name: 'Профиль'})).toHaveAttribute('aria-current', 'page')
})
test('смена вида сохраняется после перезагрузки и на других страницах', async ({page}) => {
  await page.goto('/profil/')
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-look', 'playful')
  await page.getByRole('radio', {name: 'Спокойный'}).check()
  await expect(html).toHaveAttribute('data-look', 'calm')
  await page.reload()
  await expect(html).toHaveAttribute('data-look', 'calm')
  await expect(page.getByRole('radio', {name: 'Спокойный'})).toBeChecked()
  await page.goto('/')
  await expect(html).toHaveAttribute('data-look', 'calm')
})
test('сохранённый вид стоит до запуска программы, экран не мигает', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('put.v1', JSON.stringify({look: 'calm'})))
  await page.route('**/_next/static/**/*.js', r => r.abort())
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-look', 'calm')
})
for (const look of ['playful', 'calm'])
  test(`на ширине 360 нет горизонтальной прокрутки: ${look}`, async ({page}) => {
    await page.setViewportSize({width: 360, height: 740})
    await page.addInitScript(l => localStorage.setItem('put.v1', JSON.stringify({met: true, look: l})), look)
    for (const url of ['/', '/put/', '/profil/', '/koran/', '/koran/sura/?s=2', '/enciklopediya/']) {
      await page.goto(url)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
    }
  })
test('без JavaScript текст страницы виден', async ({browser}) => {
  const page = await (await browser.newContext({javaScriptEnabled: false})).newPage()
  await page.goto('/')
  await expect(page.getByRole('heading', {level: 1})).toBeVisible()
})
