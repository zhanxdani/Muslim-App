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
for (const [w, h] of [[390, 844], [1280, 800]] as const)
  test(`по нажатию прежнее содержимое сразу уходит, небо и меню остаются: ${w}`, async ({page}) => {
    await open(page, w, h)
    const nav = page.getByRole('navigation', {name: 'Главное меню'})
    // в тот же миг, что и нажатие, без ожидания новой страницы
    const atOnce = await nav.getByRole('link', {name: 'Намаз'}).evaluate((a: HTMLElement) => { a.click(); return document.documentElement.dataset.leaving !== undefined })
    expect(atOnce).toBe(true)
    await expect(nav.getByRole('link', {name: 'Намаз'})).toHaveAttribute('aria-current', 'page')
    await expect(page.locator('html[data-leaving]')).toHaveCount(0)
    await expect(page.getByRole('heading', {level: 1})).toBeVisible()
    await expect.poll(() => page.locator('main .sky~*').first().evaluate(e => getComputedStyle(e).opacity)).toBe('1')
  })
test('пока новая страница собирается, от прежней видны только небо и меню', async ({page}) => {
  await open(page)
  await page.evaluate(() => { document.documentElement.dataset.leaving = '' })
  await expect.poll(() => page.locator('main .sky~*').first().evaluate(e => getComputedStyle(e).opacity)).toBe('0')
  await expect.poll(() => page.locator('.hero>.wrap').evaluate(e => getComputedStyle(e).opacity)).toBe('0')
  expect(await page.locator('.hero .back[vt-name=sky]').evaluate(e => getComputedStyle(e).opacity)).toBe('1')
  expect(await page.locator('.nav').evaluate(e => getComputedStyle(e).opacity)).toBe('1')
})
test('нажатие на ту же вкладку ничего не прячет', async ({page}) => {
  await open(page)
  await page.getByRole('navigation', {name: 'Главное меню'}).getByRole('link', {name: 'Сегодня'}).click()
  await page.waitForTimeout(300)
  await expect(page.locator('html[data-leaving]')).toHaveCount(0)
})
