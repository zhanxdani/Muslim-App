import {expect, test, type Page} from '@playwright/test'
import {LOOKS, seed} from './helpers'

const HERE = {cityId: 20001, done: {'intro-01': '2027-01-01'}, xp: 10} // город выбран, первый урок пройден

/* Переходы между экранами: страница сразу сменяется страницей. Никаких плёнок, въездов и снимков экрана:
   всё, что хоть миг лежит поверх новой страницы, на телефоне выглядит как остаток прежней. */
type Frame = {page: number; over: number; moves: string[]; faint: number; y: number; wait: string[]; text: string; laid: string}
/** Пишет каждый кадр: какая страница, лежит ли что-нибудь поверх неё, что в ней движется и что ещё не проступило. */
const film = (page: Page) => page.addInitScript(() => {
  // не переход: ссылка под мышью, объёмная модель, которая догрузилась, монеты и значок на рисунках (они оживают, когда до них долистали)
  const OWN = 'a:hover,button:hover,label:hover,.stage,.zak-scene,.ours'
  const w = window as unknown as {film: unknown[]; snaps: number; roll: () => void}
  w.film = []
  w.snaps = 0
  if (document.startViewTransition) { const start = document.startViewTransition.bind(document); document.startViewTransition = ((x: never) => { w.snaps++; return start(x) }) as never }
  w.roll = () => {
    const mine: unknown[] = w.film = [] // прошлая съёмка на этом кончается
    const from = performance.now(), known: (Element | null)[] = [], shot = () => {
      if (w.film !== mine) return
      const main = document.querySelector('main') ?? document.querySelector('.solo'), first = main?.firstElementChild ?? null
      if (!known.includes(first)) known.push(first)
      // во весь экран поверх страницы: неподвижно висящее, но не само меню и не листы внутри страницы
      const over = [...document.body.children].filter(e => { const c = getComputedStyle(e), b = e.getBoundingClientRect(); return c.position === 'fixed' && c.display !== 'none' && b.width >= innerWidth * 0.9 && b.height >= innerHeight * 0.5 }).length
      // бесконечное (облака, дыхание барса) живёт на странице само по себе, к переходу оно не относится; то же с прокруткой
      const moves = document.getAnimations().filter(a => { const e = a.effect as KeyframeEffect | null, on = e?.target; return !!on && !!main?.contains(on) && !on.closest(OWN) && getComputedStyle(on).visibility === 'visible' && a.timeline === document.timeline && a.playState === 'running' && e!.getComputedTiming().iterations !== Infinity })
        .map(a => (a instanceof CSSAnimation ? a.animationName : a instanceof CSSTransition ? a.transitionProperty : a.id) + ' ' + ((a.effect as KeyframeEffect).target!.getAttribute('class') ?? ''))
      const faint = main ? [main, ...main.children, ...[...main.children].flatMap(e => [...e.children])].filter(e => +getComputedStyle(e).opacity < 1 && !e.closest('[aria-hidden=true]')).length : 0
      w.film.push({page: known.indexOf(first), over, moves, faint, y: Math.round(scrollY), wait: main ? [...main.querySelectorAll('[data-wait=yes]')].map(e => e.className || e.tagName) : [], text: (main as HTMLElement | null)?.innerText ?? '', laid: main ? [...main.children, ...[...main.children].flatMap(e => [...e.children])].map(e => { const b = e.getBoundingClientRect(); return `${Math.round(b.top + scrollY)}+${Math.round(b.height)}` }).join(' ') : ''})
      if (performance.now() - from < 2500) requestAnimationFrame(shot)
    }
    shot()
  }
})
const menu = (page: Page) => page.getByRole('navigation', {name: 'Главное меню'})
/** Нажимает и отдаёт кадры, начиная с первого кадра новой страницы. */
async function go(page: Page, press: () => Promise<unknown>) {
  await page.evaluate(() => (window as unknown as {roll: () => void}).roll())
  await press()
  await expect.poll(() => page.evaluate(() => (window as unknown as {film: Frame[]}).film.filter(f => f.page > 0).length)).toBeGreaterThan(12)
  const all = await page.evaluate(() => (window as unknown as {film: Frame[]}).film)
  return {before: all.filter(f => f.page === 0), after: all.filter(f => f.page > 0)}
}
/** Страница сразу такая, какой и останется, и до неё на прежней тоже ничего не происходило. */
function plain({before, after}: {before: Frame[]; after: Frame[]}, where: string) {
  expect(before.some(f => f.over), `${where}: прежнюю ничто не закрывает`).toBe(false)
  expect(after.some(f => f.over), `${where}: поверх новой ничего нет`).toBe(false)
  expect([...new Set(after.flatMap(f => f.moves))], `${where}: новая никуда не едет и не проступает`).toEqual([])
  expect(after[0]!.wait, `${where}: в первом же кадре видно всё`).toEqual([])
  expect(after[0]!.faint, `${where}: ничего не просвечивает`).toBe(after.at(-1)!.faint)
  expect(after[0]!.text, `${where}: слова потом не меняются`).toBe(after.at(-1)!.text)
  expect(after[0]!.laid, `${where}: ничего не сдвигается`).toBe(after.at(-1)!.laid)
}

for (const look of LOOKS) test(`вкладка сразу сменяется вкладкой: ${look}`, async ({page}) => {
  await film(page)
  await seed(page, {...HERE, look})
  await page.goto('/')
  await page.waitForTimeout(1600) // при открытии сайта солнце встаёт, это не переход
  for (const name of ['Коран', 'Намаз', 'Путь', 'Статьи', 'Профиль', 'Сегодня']) {
    await page.evaluate(() => scrollTo(0, 500))
    const all = await go(page, () => menu(page).getByRole('link', {name, exact: true}).click())
    plain(all, name)
    expect([...new Set(all.after.map(f => f.y))], `${name}: с первого же кадра с самого верха`).toEqual([0])
  }
  expect(await page.evaluate(() => (window as unknown as {snaps: number}).snaps), 'снимков экрана нет').toBe(0)
})
test('арабские буквы приходят заранее: карточка суры не подпрыгивает', async ({page}) => {
  await page.route('**/scheherazade*', async r => { await new Promise(done => setTimeout(done, 600)); await r.continue() })
  await film(page)
  await seed(page, HERE)
  await page.goto('/')
  await page.waitForTimeout(2000)
  await page.evaluate(() => (window as unknown as {roll: () => void}).roll())
  await menu(page).getByRole('link', {name: 'Коран', exact: true}).click()
  await page.waitForTimeout(1500)
  const after = (await page.evaluate(() => (window as unknown as {film: Frame[]}).film)).filter(f => f.page > 0)
  plain({before: [], after}, 'Коран')
})
test('урок открывается и закрывается сразу', async ({page}) => {
  await film(page)
  await seed(page, HERE)
  await page.goto('/')
  await page.waitForTimeout(1600)
  plain(await go(page, () => page.getByRole('link', {name: 'Начать урок'}).click()), 'урок')
  await expect(page.getByRole('button', {name: 'Дальше'})).toBeVisible()
  await expect(menu(page)).toBeHidden()
  plain(await go(page, () => page.getByRole('link', {name: 'Закрыть урок'}).click()), 'обратно')
  await expect(menu(page)).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('button', {name: 'Дальше'})).toBeVisible()
})
// у каждой такой страницы своё: город, время, луна, компас, счёт. Всё это уже известно и ждать его не нужно
for (const [from, to] of [['/', '/vremya/'], ['/namaz/', '/kibla/'], ['/namaz/', '/dua/'], ['/namaz/', '/namaz/naizust/'], ['/koran/', '/koran/naizust/'], ['/enciklopediya/', '/zakyat/'], ['/vremya/', '/ramadan/'], ['/profil/', '/ustanovka/']] as const)
  test(`страница внутри раздела открывается сразу целиком: ${to}`, async ({page}) => {
    await film(page)
    await seed(page, HERE)
    await page.goto(from)
    await page.waitForTimeout(1600)
    plain(await go(page, () => page.locator(`main a[href="${to}"]`).first().click()), to)
    await page.mouse.move(2, 300) // под мышью ссылка сама меняет вид
    plain(await go(page, () => page.goBack()), 'кнопка «Назад»')
  })
test('статья и обратно', async ({page}) => {
  await film(page)
  await seed(page, HERE)
  await page.goto('/enciklopediya/')
  await page.waitForTimeout(1600)
  plain(await go(page, () => page.locator('main a[href^="/enciklopediya/"]').first().click()), 'статья')
  await page.mouse.move(2, 300)
  plain(await go(page, () => page.goBack()), 'кнопка «Назад»')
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
  await seed(page, {})
  await page.goto('/')
  await menu(page).evaluate(nav => { for (const href of ['/koran/', '/enciklopediya/', '/namaz/']) nav.querySelector<HTMLElement>(`a[href="${href}"]`)!.click() })
  await expect(page).toHaveURL(/\/namaz\/$/)
  await expect(page.getByRole('heading', {level: 1, name: 'Намаз по шагам'})).toBeVisible()
  await expect(menu(page).locator('[data-lit]')).toHaveText(['Намаз'])
})
test('вернулся на ту же вкладку, пока страница не сменилась: всё на месте', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  await menu(page).evaluate(nav => { for (const href of ['/koran/', '/']) nav.querySelector<HTMLElement>(`a[href="${href}"]`)!.click() })
  await page.waitForTimeout(900)
  await expect(page).toHaveURL(/\/$/)
  await expect(menu(page).locator('[data-lit]')).toHaveText(['Сегодня'])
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
test('страница не открылась: отметка в меню возвращается', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  // переход не состоится, хотя меню нажатие увидело
  await menu(page).evaluate(nav => {
    const push = history.pushState
    history.pushState = () => {}
    nav.querySelector<HTMLElement>('a[href="/koran/"]')!.addEventListener('click', e => e.preventDefault(), {capture: true})
    nav.querySelector<HTMLElement>('a[href="/koran/"]')!.click()
    history.pushState = push
  })
  await page.waitForTimeout(300)
  await expect(menu(page).locator('[data-lit]')).toHaveText(['Сегодня'])
})
