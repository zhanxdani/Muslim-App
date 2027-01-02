import {expect, test, type Page} from '@playwright/test'
import {seed} from './helpers'

/* Большой экран компьютера: содержимое не должно ютиться мелким островком наверху. */
async function open(page: Page, url: string, w = 1920, h = 1080) {
  await page.setViewportSize({width: w, height: h})
  await page.clock.setFixedTime(new Date('2026-12-24T13:00:00+05:00'))
  await page.route('https://api.muftyat.kz/**', r => r.abort())
  await seed(page, {cityId: 72, xp: 50, done: {'intro-01': '2026-12-22'}, at: {'purity-02': 99}})
  await page.goto(url)
  await expect(page.locator('[data-wait=yes]')).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready) // под нагрузкой шрифт приходит позже и сдвигает строки
}
const size = (page: Page, sel: string) => page.locator(sel).first().evaluate(el => parseFloat(getComputedStyle(el).fontSize))

test('карточка урока на большом экране крупная и стоит посередине', async ({page}) => {
  await open(page, '/urok/intro-02/')
  const card = (await page.locator('.card.two').boundingBox())!
  expect(card.width).toBeGreaterThanOrEqual(1300)
  expect(card.height).toBeGreaterThanOrEqual(600)
  expect(Math.abs(card.y + card.height / 2 - 540)).toBeLessThan(110)
  expect(await size(page, '.say>p')).toBeGreaterThanOrEqual(22)
  // кнопки под карточкой видны без прокрутки
  const next = (await page.getByRole('button', {name: 'Дальше'}).boundingBox())!
  expect(next.y + next.height).toBeLessThanOrEqual(1080)
})
test('вопрос на большом экране: крупные ответы, карточка не прижата к верху', async ({page}) => {
  await open(page, '/urok/purity-02/')
  await page.locator('.ask').evaluate(e => Promise.all(e.getAnimations().map(a => a.finished)))
  const ask = (await page.locator('.ask').boundingBox())!
  expect(ask.width).toBeGreaterThanOrEqual(900)
  expect(ask.y).toBeGreaterThanOrEqual(200)
  expect(await size(page, '.opt')).toBeGreaterThanOrEqual(21)
  // после ответа карточка стоит на месте, лист с ответом её не закрывает
  await page.locator('.opt').first().click()
  await expect(page.locator('.tell[data-mark]')).toBeVisible()
  const gap = async () => { const then = (await page.locator('.ask').boundingBox())!, tell = (await page.locator('.tell').boundingBox())!; return {moved: Math.abs(then.y - ask.y) < 2, clear: then.y + then.height <= tell.y} }
  await expect.poll(gap).toEqual({moved: true, clear: true})
})
for (const [w, h] of [[1536, 864], [1920, 1080], [2560, 1440]] as const)
  test(`на экране ${w} страницы не едут вбок и текст растёт вместе с экраном`, async ({page}) => {
    for (const url of ['/', '/put/', '/urok/intro-02/', '/enciklopediya/', '/enciklopediya/omovenie/', '/koran/', '/koran/sura/?s=1', '/vremya/', '/namaz/', '/profil/', '/ramadan/', '/kibla/', '/zakyat/', '/dua/', '/vblizi/', '/namaz/pozy/']) {
      await open(page, url, w, h)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), url).toBeLessThanOrEqual(0)
    }
    expect(await size(page, 'html')).toBeGreaterThanOrEqual(w >= 1900 ? 20 : 18)
  })
test('карточка урока на главной растёт вместе с текстом: название не рвётся на четыре строки', async ({page}) => {
  await open(page, '/')
  const card = (await page.locator('.next').boundingBox())!, hero = (await page.locator('.hero').boundingBox())!
  expect(card.width).toBeGreaterThanOrEqual(480)
  expect(card.y).toBeGreaterThan(hero.y + 150) // не наезжает на приветствие
})
test('на обычном ноутбуке 1280 размер текста прежний', async ({page}) => {
  await open(page, '/', 1280, 800)
  expect(await size(page, 'html')).toBe(16)
})
