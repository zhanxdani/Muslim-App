import {expect, test, type Page} from '@playwright/test'
import {LOOKS, seed} from './helpers'

/* Переходы между экранами. Меню живёт на экране всегда. Прежняя страница уходит под небо, новая появляется под ним и въезжает,
   поэтому на телефоне нигде не остаётся кусок прежнего экрана. */
type Frame = {at: number; title: string; veil: number; drop: number; leaving: boolean; moves: string[]}
/** Пишет каждый кадр: что за страница, насколько закрыт экран, что движется. */
const film = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as {film: unknown[]; snaps: number; roll: () => void}
  w.film = []
  w.snaps = 0
  if (document.startViewTransition) { const start = document.startViewTransition.bind(document); document.startViewTransition = ((x: never) => { w.snaps++; return start(x) }) as never }
  w.roll = () => {
    w.film = []
    const from = performance.now(), shot = () => {
      const veil = document.querySelector('.mist')!, drop = document.querySelector<HTMLElement>('.bloom'), on = drop && getComputedStyle(drop).display !== 'none'
      const box = veil.getBoundingClientRect(), whole = box.left <= 0 && box.top <= 0 && box.right >= innerWidth && box.bottom >= innerHeight
      w.film.push({
        at: performance.now() - from, title: document.querySelector('h1')?.textContent ?? '', veil: whole ? +getComputedStyle(veil).opacity : 0,
        drop: on ? +getComputedStyle(drop).opacity * new DOMMatrix(getComputedStyle(drop).transform).a : 0,
        leaving: document.documentElement.dataset.leaving !== undefined,
        moves: document.getAnimations().flatMap(a => (a.playState === 'running' && !(a instanceof CSSTransition) ? [a instanceof CSSAnimation ? a.animationName : a.id] : [])),
      })
      if (performance.now() - from < 2500) requestAnimationFrame(shot)
    }
    requestAnimationFrame(shot)
  }
})
const frames = (page: Page) => page.evaluate(() => (window as unknown as {film: Frame[]}).film)
const menu = (page: Page) => page.getByRole('navigation', {name: 'Главное меню'})
/** Нажимает и ждёт, пока всё доедет. Возвращает кадры перехода. */
async function go(page: Page, press: () => Promise<unknown>, title: string | RegExp) {
  await page.evaluate(() => (window as unknown as {roll: () => void}).roll())
  await press()
  await expect(page.getByRole('heading', {level: 1, name: title})).toBeVisible()
  await expect(page.locator('html[data-leaving]')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter(a => /^come-|^rise-in/.test(a.id)).length)).toBe(0)
  return frames(page)
}
/** Насколько экран закрыт в том кадре, когда страница сменилась. */
const covered = (all: Frame[]) => { const i = all.findIndex((f, k) => k > 0 && f.title !== all[0]!.title); expect(i).toBeGreaterThan(0); return Math.max(all[i]!.veil, all[i]!.drop, all[i - 1]!.veil, all[i - 1]!.drop) }
const tab = (page: Page, name: string, title: string) => go(page, () => menu(page).getByRole('link', {name, exact: true}).click(), title)

for (const look of LOOKS) test(`вкладки: новая страница въезжает со стороны нажатой, прежней под ней уже нет: ${look}`, async ({page}) => {
  await film(page)
  await seed(page, {look})
  await page.goto('/')
  const right = await tab(page, 'Коран', 'Коран')
  expect(right.flatMap(f => f.moves)).toContain('come-right')
  expect(covered(right), 'страница сменилась, когда прежней уже не видно').toBeGreaterThan(0.95)
  const left = await tab(page, 'Намаз', 'Намаз по шагам')
  expect(left.flatMap(f => f.moves)).toContain('come-left')
  expect(covered(left)).toBeGreaterThan(0.95)
})
test('после перехода на экране ничего не остаётся', async ({page}) => {
  await film(page)
  await seed(page, {})
  await page.goto('/')
  await page.evaluate(() => scrollTo(0, 500)) // пролистанная главная: здесь раньше висел кусок мечети
  await tab(page, 'Коран', 'Коран')
  await expect.poll(async () => { const {veil, drop, leaving} = (await frames(page)).at(-1)!; return {veil, drop, leaving} }).toEqual({veil: 0, drop: 0, leaving: false})
  expect(await page.evaluate(() => scrollY)).toBe(0)
  expect(await page.evaluate(() => (window as unknown as {snaps: number}).snaps), 'снимков экрана нет: из-за них телефон замирал').toBe(0)
})
test('меню одно на весь сайт: при переходе оно не пересоздаётся', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  await menu(page).evaluate(e => { (e as unknown as {mine: boolean}).mine = true })
  for (const name of ['Коран', 'Статьи', 'Профиль', 'Намаз']) {
    await menu(page).getByRole('link', {name, exact: true}).click()
    await expect(menu(page).getByRole('link', {name, exact: true})).toHaveAttribute('aria-current', 'page')
  }
  expect(await menu(page).evaluate(e => (e as unknown as {mine?: boolean}).mine)).toBe(true)
})
test('капля в меню трогается сразу, не дожидаясь новой страницы', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  const before = await menu(page).evaluate(async nav => {
    const here = nav.querySelector('.here')!, x = () => here.getBoundingClientRect().x, from = x(), title = () => document.querySelector('h1')!.textContent, was = title()
    nav.querySelector<HTMLElement>('a[href="/koran/"]')!.click()
    while (title() === was && x() - from < 8) await new Promise(requestAnimationFrame)
    return {moved: x() - from, same: title() === was}
  })
  expect(before.same).toBe(true)
  expect(before.moved).toBeGreaterThanOrEqual(8)
})
test('передумал и нажал другую вкладку: открывается последняя', async ({page}) => {
  await film(page)
  await seed(page, {})
  await page.goto('/')
  const all = await go(page, () => menu(page).evaluate(nav => { for (const href of ['/koran/', '/enciklopediya/', '/namaz/']) nav.querySelector<HTMLElement>(`a[href="${href}"]`)!.click() }), 'Намаз по шагам')
  expect(all.at(-1)!).toMatchObject({veil: 0, drop: 0, leaving: false})
  await expect(page).toHaveURL(/\/namaz\/$/)
})
test('вернулся на ту же вкладку, пока страница не сменилась: всё на месте', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  await menu(page).evaluate(nav => { for (const href of ['/koran/', '/']) nav.querySelector<HTMLElement>(`a[href="${href}"]`)!.click() })
  await page.waitForTimeout(900)
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('html[data-leaving]')).toHaveCount(0)
  await expect(page.locator('.mist')).toHaveCSS('opacity', '0')
  await expect(menu(page).getByRole('link', {name: 'Сегодня'})).toHaveAttribute('data-lit', '')
})
test('каплю можно вести пальцем: где отпустили, та вкладка и открылась', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  const box = async (name: string) => { const b = (await menu(page).getByRole('link', {name, exact: true}).boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const }
  const a = await box('Сегодня'), b = await box('Статьи')
  await page.mouse.move(...a)
  await page.mouse.down()
  await page.mouse.move(...b, {steps: 8})
  await expect(menu(page).getByRole('link', {name: 'Статьи'})).toHaveAttribute('data-lit', '')
  await expect(page).toHaveURL(/\/$/) // пока палец на меню, страница прежняя
  await expect.poll(async () => { const drop = (await page.locator('.nav .here').boundingBox())!; return Math.abs(drop.x + drop.width / 2 - b[0]) }).toBeLessThan(6)
  await page.mouse.up()
  await expect(page).toHaveURL(/\/enciklopediya\/$/)
  await expect(page.getByRole('heading', {level: 1})).toBeVisible()
  await expect(page.locator('.nav [data-held]')).toHaveCount(0)
})
test('урок раскрывается из нажатой точки и сворачивается обратно', async ({page}) => {
  await film(page)
  await seed(page, {})
  await page.goto('/')
  const open = await go(page, () => page.getByRole('link', {name: 'Начать урок'}).click(), /./)
  await expect(page.getByRole('button', {name: 'Дальше'})).toBeVisible()
  expect(covered(open), 'круг закрыл главную раньше, чем появился урок').toBeGreaterThan(0.95)
  expect(open.some(f => f.drop > 0 && f.drop < 0.9), 'круг растёт, а не появляется сразу').toBe(true)
  await go(page, () => page.getByRole('link', {name: 'Закрыть урок'}).click(), /./)
  await expect(menu(page)).toBeVisible()
  await expect(page.locator('.bloom')).toBeHidden()
  const shut = await frames(page)
  expect(covered(shut)).toBeGreaterThan(0.95)
  expect(shut.filter(f => f.title === shut.at(-1)!.title).some(f => f.drop > 0.05 && f.drop < 0.9), 'над новой страницей круг сжимается').toBe(true)
})
test('кнопка «Назад» телефона: страница сразу, без второй анимации', async ({page}) => {
  await film(page)
  await seed(page, {})
  await page.goto('/')
  await tab(page, 'Коран', 'Коран')
  await page.evaluate(() => (window as unknown as {roll: () => void}).roll())
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
  await page.waitForTimeout(400)
  const all = await frames(page)
  expect(Math.max(...all.map(f => Math.max(f.veil, f.drop)))).toBe(0)
  expect(all.flatMap(f => f.moves).filter(m => /^come-|^rise-in/.test(m))).toEqual([])
})
test('страница не пришла: прежняя возвращается', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  await menu(page).evaluate(nav => {
    // переход не состоится: второе, настоящее нажатие гасим
    let n = 0
    nav.addEventListener('click', e => { if (++n > 1) { e.preventDefault(); e.stopImmediatePropagation() } }, true)
    nav.querySelector<HTMLElement>('a[href="/koran/"]')!.click()
  })
  await expect(page.locator('.mist')).toHaveCSS('opacity', '1')
  await expect(page.locator('.mist')).toHaveCSS('opacity', '0', {timeout: 6000})
  await expect(menu(page).getByRole('link', {name: 'Сегодня'})).toHaveAttribute('data-lit', '')
})
test('кто просил без движения, видит новый экран сразу', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await film(page)
  await seed(page, {})
  await page.goto('/')
  const all = await tab(page, 'Коран', 'Коран')
  expect(Math.max(...all.map(f => Math.max(f.veil, f.drop)))).toBe(0)
  expect(all.flatMap(f => f.moves)).toEqual([])
})
test('плёнка сразу цвета новой страницы: посреди перехода низ не перекрашивается', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  const floor = () => page.locator('.mist').evaluate(e => getComputedStyle(e).backgroundColor), ground = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  for (const name of ['Коран', 'Сегодня', 'Статьи']) {
    await menu(page).getByRole('link', {name, exact: true}).click()
    const under = await floor()
    await expect(menu(page).getByRole('link', {name, exact: true})).toHaveAttribute('aria-current', 'page')
    expect(under, name).toBe(await ground())
  }
})
