import {expect, test, type Page} from '@playwright/test'
import {seed} from './helpers'

const live = (page: Page) => page.locator('.stage[data-state=live]')
async function open(page: Page, url: string, when = '2026-12-24T13:00') {
  await page.clock.setFixedTime(new Date(`${when}:00+05:00`))
  await page.route('https://api.muftyat.kz/**', r => r.abort())
  await seed(page, {cityId: 72})
  await page.goto(url)
}
/** Устройство, которое не рисует объём. */
const flat = (page: Page) => page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return /webgl/.test(kind) ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest) } as typeof get })

test('«Вблизи»: модель оживает, её выбирают кнопками, подпись ведёт в статью', async ({page}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await open(page, '/vblizi/')
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Вблизи')
  await expect(page.getByRole('img', {name: 'Кааба'})).toBeVisible()
  await expect(live(page)).toHaveAttribute('data-model', 'kaaba')
  await expect(page.locator('.stage canvas')).toHaveCount(1)
  await expect(page.getByRole('button', {name: 'Кааба'})).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('link', {name: 'Статья «Хадж и умра»'})).toHaveAttribute('href', '/enciklopediya/hadzh/')
  await page.getByRole('button', {name: 'Мечеть'}).click()
  await expect(live(page)).toHaveAttribute('data-model', 'mosque')
  await expect(page.locator('.stage canvas')).toHaveCount(1)
  await expect(page.getByRole('button', {name: 'Мечеть'})).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL(/#mosque$/)
  await expect(page.locator('.near-view').getByRole('status')).toContainText('Эта же мечеть стоит в пейзаже сайта')
  for (const name of ['Коран на подставке', 'Фонарь', 'Луна сегодня вечером']) {
    await page.getByRole('button', {name}).click()
    await expect(page.getByRole('img', {name})).toBeVisible()
    await expect(live(page)).toHaveCount(1)
  }
  expect(errors).toEqual([])
})
test('адрес с решёткой открывает нужную модель сразу', async ({page}) => {
  await open(page, '/vblizi/#lantern')
  await expect(live(page)).toHaveAttribute('data-model', 'lantern')
  await expect(page.getByRole('button', {name: 'Фонарь'})).toHaveAttribute('aria-pressed', 'true')
})
test('модель поворачивается рукой, подсказка после этого уходит', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await open(page, '/vblizi/')
  const stage = live(page), box = (await stage.boundingBox())!
  await expect(stage.locator('.stage-hint')).toHaveText('Покрутите')
  const before = await stage.locator('canvas').screenshot()
  // без движения на экране модель стоит: два снимка подряд одинаковы
  expect((await stage.locator('canvas').screenshot()).equals(before)).toBe(true)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await expect(stage).toHaveAttribute('data-held', '')
  await page.mouse.move(box.x + box.width / 2 + 90, box.y + box.height / 2, {steps: 6})
  await page.mouse.up()
  await expect(stage).not.toHaveAttribute('data-held', '')
  await expect(stage.locator('.stage-hint')).toHaveCount(0)
  await expect.poll(async () => (await stage.locator('canvas').screenshot()).equals(before)).toBe(false)
})
test('там, где объём не рисуется, на месте модели остаётся рисунок, и страница работает', async ({page}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await flat(page)
  await open(page, '/vblizi/')
  await expect(page.getByRole('img', {name: 'Кааба'})).toBeVisible()
  await page.getByRole('button', {name: 'Мечеть'}).click()
  await expect(page.getByRole('img', {name: 'Мечеть'})).toBeVisible()
  await expect(page.locator('.stage')).toHaveAttribute('data-state', 'still')
  await expect(page.locator('.stage-still svg')).toBeVisible()
  await expect(page.locator('.stage canvas')).toHaveCount(0)
  await expect(page.locator('.stage-hint')).toHaveCount(0)
  expect(errors).toEqual([])
})
test('рамадан: луна объёмная, а без объёма остаётся нарисованная', async ({page}) => {
  await open(page, '/ramadan/')
  const moon = page.getByRole('img', {name: 'Луна сегодня вечером'})
  await expect(moon).toHaveAttribute('data-state', 'live')
  await expect(moon.locator('.moon .lit')).toHaveCount(1)
  const size = (await moon.boundingBox())!
  expect(Math.abs(size.width - size.height)).toBeLessThan(1)
  await page.close()
})
test('рамадан без объёма: нарисованная луна на месте', async ({page}) => {
  await flat(page)
  await open(page, '/ramadan/')
  const moon = page.getByRole('img', {name: 'Луна сегодня вечером'})
  await expect(moon).toHaveAttribute('data-state', 'still')
  await expect(moon.locator('.moon .lit')).toBeVisible()
})
test('в статье модель стоит под вступлением и ведёт на страницу «Вблизи»', async ({page}) => {
  await open(page, '/enciklopediya/hadzh/')
  await page.locator('figure.model').scrollIntoViewIfNeeded()
  await expect(page.locator('figure.model .stage')).toHaveAttribute('data-state', 'live')
  await page.getByRole('link', {name: 'Рассмотреть крупнее'}).click()
  await expect(page).toHaveURL(/\/vblizi\/#kaaba$/)
  await expect(live(page)).toHaveAttribute('data-model', 'kaaba')
  // в статье без модели рамки нет
  await page.goto('/enciklopediya/omovenie/')
  await expect(page.getByRole('heading', {level: 1})).toBeVisible()
  await expect(page.locator('figure.model')).toHaveCount(0)
})
test('из энциклопедии на страницу «Вблизи» ведёт полоса', async ({page}) => {
  await open(page, '/enciklopediya/')
  await page.getByRole('link', {name: /Рассмотреть вблизи/}).click()
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Вблизи')
  await page.getByRole('link', {name: 'Все статьи'}).click()
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Энциклопедия')
})
test('на компьютере модель и выбор стоят рядом и помещаются в окно', async ({page}) => {
  await page.setViewportSize({width: 1280, height: 800})
  await open(page, '/vblizi/')
  const stage = (await live(page).boundingBox())!, pick = (await page.locator('.near-pick').boundingBox())!
  expect(pick.x).toBeGreaterThan(stage.x + stage.width)
  expect(stage.y + stage.height).toBeLessThanOrEqual(800)
})
test('на телефоне под моделью видны кнопки выбора', async ({page}) => {
  await open(page, '/vblizi/')
  await expect(live(page)).toHaveCount(1)
  const pick = (await page.getByRole('button', {name: 'Фонарь'}).boundingBox())!, nav = (await page.getByRole('navigation', {name: 'Главное меню'}).boundingBox())!
  expect(pick.y + pick.height).toBeLessThanOrEqual(nav.y)
})
test('открытая сборка: пока имам не посмотрел модели, их не видно', async ({page}) => {
  const base = 'http://localhost:4174'
  await page.clock.setFixedTime(new Date('2026-12-24T13:00:00+05:00'))
  await page.route('https://api.muftyat.kz/**', r => r.abort())
  await seed(page, {cityId: 72})
  await page.goto(`${base}/vblizi/`)
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Вблизи')
  await expect(page.getByText('Модели появятся здесь после проверки.')).toBeVisible()
  await expect(page.locator('.stage')).toHaveCount(0)
  await page.goto(`${base}/ramadan/`)
  await expect(page.locator('.tonight .lit, .tonight.moon .lit')).toHaveCount(1)
  await expect(page.locator('.stage')).toHaveCount(0)
  await page.goto(`${base}/enciklopediya/`)
  await expect(page.getByRole('heading', {level: 1})).toBeVisible()
  await expect(page.getByRole('link', {name: /Рассмотреть вблизи/})).toHaveCount(0)
})
test('если устройство потеряло объём посреди работы, на месте модели снова рисунок, а потом модель возвращается', async ({page}) => {
  await open(page, '/vblizi/')
  await expect(live(page)).toHaveCount(1)
  await page.evaluate(() => { const gl = document.querySelector<HTMLCanvasElement>('.stage canvas')!.getContext('webgl2')!; (window as unknown as {ext: WEBGL_lose_context}).ext = gl.getExtension('WEBGL_lose_context')!; (window as unknown as {ext: WEBGL_lose_context}).ext.loseContext() })
  await expect(page.locator('.stage')).toHaveAttribute('data-state', 'still')
  await expect(page.locator('.stage-still svg')).toBeVisible()
  await page.evaluate(() => (window as unknown as {ext: WEBGL_lose_context}).ext.restoreContext())
  await expect(live(page)).toHaveCount(1)
})
test('луна в рамадане сама не движется: кадры не рисуются, пока её не трогают', async ({page}) => {
  await open(page, '/ramadan/')
  await expect(live(page)).toHaveCount(1)
  const frames = await page.evaluate(() => new Promise<number>(done => { const gl = document.querySelector<HTMLCanvasElement>('.stage canvas')!.getContext('webgl2')!; let n = 0; const draw = gl.drawElements.bind(gl); gl.drawElements = (...a: Parameters<typeof draw>) => { n++; draw(...a) }; setTimeout(() => done(n), 600) }))
  expect(frames).toBe(0)
})
