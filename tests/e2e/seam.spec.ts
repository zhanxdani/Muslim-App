import {expect, test, type Page} from '@playwright/test'
import {seed} from './helpers'

/* Переход по меню без швов: старая страница не висит, пока собирается новая, и не накладывается на неё. */
const TABS = ['Намаз', 'Коран', 'Путь', 'Статьи', 'Профиль', 'Сегодня']
async function open(page: Page, w = 1280, h = 800) {
  await page.setViewportSize({width: w, height: h})
  await page.route('https://api.muftyat.kz/**', r => r.abort())
  await seed(page, {cityId: 72})
  await page.goto('/')
  await expect(page.locator('[data-wait=yes]')).toHaveCount(0)
}
test('программа всех вкладок подгружена заранее: по нажатию её не ждут', async ({page}) => {
  await open(page)
  await expect(page.locator('html[data-warm]')).toHaveCount(1, {timeout: 15_000})
  const nav = page.getByRole('navigation', {name: 'Главное меню'}), late: string[] = []
  for (const name of TABS) {
    const from = await page.evaluate(() => performance.now())
    await nav.getByRole('link', {name}).click()
    await expect(nav.getByRole('link', {name})).toHaveAttribute('aria-current', 'page')
    // что пришло по сети между нажатием и новой страницей; взятое из заранее загруженного весит ноль
    const got = await page.evaluate(t => (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(e => e.startTime > t && /chunks\/.*\.js/.test(e.name) && e.transferSize > 0).map(e => new URL(e.name).pathname), from)
    // своя программа вкладки перечислена в её странице. Остальное новая страница готовит уже для своих ссылок, этого никто не ждёт
    const own = await (await page.request.get(new URL(page.url()).pathname)).text()
    late.push(...got.filter(src => own.includes(`src="${src}"`)))
    await page.waitForTimeout(400)
  }
  expect(late).toEqual([])
})
test('связь медленная: вкладки всё равно открываются сразу, сеть никто не ждёт', async ({page}) => {
  await open(page, 390, 844)
  await expect(page.locator('html[data-warm]')).toHaveCount(1, {timeout: 15_000})
  await page.waitForTimeout(500)
  await page.route('**/*', async r => { await new Promise(f => setTimeout(f, 2500)); await r.continue().catch(() => {}) })
  const nav = page.getByRole('navigation', {name: 'Главное меню'}), slow: string[] = []
  for (const name of TABS) {
    const from = Date.now()
    await nav.getByRole('link', {name}).click()
    await expect(nav.getByRole('link', {name})).toHaveAttribute('aria-current', 'page', {timeout: 9000})
    if (Date.now() - from > 1200) slow.push(`${name} ${Date.now() - from}`)
  }
  expect(slow).toEqual([])
})
test('нажатие на ту же вкладку ничего не меняет', async ({page}) => {
  await open(page)
  await page.locator('main').evaluate(e => { (e.firstElementChild as unknown as {mine: boolean}).mine = true })
  await page.getByRole('navigation', {name: 'Главное меню'}).getByRole('link', {name: 'Сегодня'}).click()
  await page.waitForTimeout(300)
  expect(await page.locator('main').evaluate(e => (e.firstElementChild as unknown as {mine?: boolean}).mine)).toBe(true)
  await expect(page.getByRole('heading', {level: 1})).toBeVisible()
})
