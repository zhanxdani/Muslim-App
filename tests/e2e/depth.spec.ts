import {expect, test, type Page} from '@playwright/test'
import {seed} from './helpers'

/* Глубина пейзажа: ближние слои идут за мышью дальше дальних. */
const shift = (page: Page, layer: string) => page.locator(`.hero .playful-only .${layer}`).evaluate(e => new DOMMatrixReadOnly(getComputedStyle(e).translate === 'none' ? '' : `translate(${getComputedStyle(e).translate})`).e)
async function open(page: Page) {
  await page.setViewportSize({width: 1280, height: 800})
  await seed(page, {cityId: 72})
  await page.goto('/')
  await expect(page.locator('[data-wait=yes]')).toHaveCount(0)
  await page.locator('.hero .l4').evaluate(e => Promise.all(e.getAnimations().filter(a => (a as CSSAnimation).animationName === 'settle').map(a => a.finished)))
}
test('мышь у правого края: передний слой сдвинут сильнее дальнего, у левого края в другую сторону', async ({page}) => {
  await open(page)
  await page.mouse.move(1270, 300)
  await expect.poll(() => shift(page, 'l4')).toBeGreaterThan(8)
  const [far, near] = [await shift(page, 'l1'), await shift(page, 'l4')]
  expect(far).toBeGreaterThan(0)
  expect(near).toBeGreaterThan(far * 3)
  await page.mouse.move(10, 300)
  await expect.poll(() => shift(page, 'l4')).toBeLessThan(-8)
  // края пейзажа при этом не оголяются: слой шире экрана с запасом
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('кто просил меньше движения, у того пейзаж стоит', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await open(page)
  await page.mouse.move(1270, 300)
  await page.waitForTimeout(500)
  expect(await shift(page, 'l4')).toBe(0)
})
