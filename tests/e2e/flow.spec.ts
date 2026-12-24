import {expect, test, type Page} from '@playwright/test'
import {LOOKS, seed} from './helpers'

/** Запоминает, что двигалось во время перехода: имя части и движение. Нулевые по времени правки, которыми React прячет лишние слои, движением не считаются. */
const watch = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as {moves: string[]; seen: number}, start = document.startViewTransition.bind(document)
  w.moves = []
  w.seen = 0
  document.startViewTransition = ((x: never) => {
    const move = start(x)
    void move.ready.then(() => { w.seen++; w.moves = document.getAnimations().flatMap(a => { const e = a.effect as KeyframeEffect; return e.pseudoElement?.startsWith('::view-transition') && e.getTiming().duration ? [`${e.pseudoElement.replace(/\(.*/, '')} ${(a as CSSAnimation).animationName}`] : [] }) }, () => {})
    return move
  }) as never
})
const tap = async (page: Page, name: string, title: string) => {
  await page.evaluate(() => { (window as unknown as {moves: string[]}).moves = [] })
  await page.getByRole('navigation').getByRole('link', {name, exact: true}).click()
  await expect(page.getByRole('heading', {level: 1, name: title})).toBeVisible()
  await expect.poll(() => page.evaluate(() => (window as unknown as {moves: string[]}).moves.length)).toBeGreaterThan(0)
  const moves = await page.evaluate(() => (window as unknown as {moves: string[]}).moves)
  await page.waitForFunction(() => !(document as {activeViewTransition?: unknown}).activeViewTransition)
  return moves
}
for (const look of LOOKS) test(`вкладки едут в сторону нажатой, небо остаётся: ${look}`, async ({page}) => {
  await watch(page)
  await seed(page, {look})
  await page.goto('/')
  const right = await tap(page, 'Коран', 'Коран')
  expect(right).toContain('::view-transition-old leave-left')
  expect(right).toContain('::view-transition-new come-right')
  expect(right.filter(m => m.includes('sky')).length, 'небо переходит отдельно от содержимого').toBeGreaterThan(0)
  const left = await tap(page, 'Намаз', 'Намаз по шагам')
  expect(left).toContain('::view-transition-old leave-right')
  expect(left).toContain('::view-transition-new come-left')
})
test('метка меню трогается сразу, не дожидаясь новой страницы', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  // переход не начнётся: видно только ответ самого меню
  await page.evaluate(() => { document.startViewTransition = (() => { throw new Error('ещё нет') }) as never })
  await page.getByRole('navigation').getByRole('link', {name: 'Время', exact: true}).dispatchEvent('click')
  expect(await page.evaluate(() => document.querySelector('.nav .here')!.getAnimations().length)).toBe(1)
})
test('урок раскрывается из нажатой точки и сворачивается обратно', async ({page}) => {
  await watch(page)
  await seed(page, {})
  await page.goto('/')
  await page.getByRole('link', {name: 'Начать урок'}).click()
  await expect(page.getByRole('button', {name: 'Дальше'})).toBeVisible()
  await expect.poll(() => page.evaluate(() => (window as unknown as {moves: string[]}).moves)).toContain('::view-transition-new open')
  expect(await page.evaluate(() => parseFloat(document.documentElement.style.getPropertyValue('--tap-y')))).toBeGreaterThan(300)
  await page.waitForFunction(() => !(document as {activeViewTransition?: unknown}).activeViewTransition)
  await page.getByRole('link', {name: 'Закрыть урок'}).click()
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect.poll(() => page.evaluate(() => (window as unknown as {moves: string[]}).moves)).toContain('::view-transition-old shut')
})
test('кто просил без движения, видит новый экран сразу', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await watch(page)
  await seed(page, {})
  await page.goto('/')
  await page.getByRole('navigation').getByRole('link', {name: 'Коран', exact: true}).click()
  await expect(page.getByRole('heading', {level: 1, name: 'Коран'})).toBeVisible()
  await expect.poll(() => page.evaluate(() => (window as unknown as {seen: number}).seen)).toBeGreaterThan(0) // переход был, но без движения
  expect(await page.evaluate(() => (window as unknown as {moves: string[]}).moves)).toEqual([])
})
