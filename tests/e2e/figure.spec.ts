import {expect, test, type Locator, type Page} from '@playwright/test'
import {seed} from './helpers'

const live = (page: Page) => page.locator('.figure[data-state=live]')
const title = (page: Page) => page.getByRole('heading', {level: 2})
/** Снимок самой фигуры, без кнопок под ней. Ждёт, пока рисунок целиком сменится объёмом. */
async function look(at: Locator) {
  await at.evaluate(e => Promise.all(e.getAnimations({subtree: true}).filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))))
  const b = (await at.boundingBox())!
  return at.page().screenshot({clip: {x: b.x, y: b.y, width: b.width, height: b.height * 0.8}})
}
async function open(page: Page, url: string, p: object = {sex: 'male'}) {
  await page.route('**/api/**', r => r.abort())
  await seed(page, {cityId: 20001, ...p})
  await page.goto(url)
}
/** Считает кадры, которые фигура рисует за это время. */
const frames = (page: Page, ms: number) => page.evaluate(ms => new Promise<number>(done => {
  const gl = document.querySelector<HTMLCanvasElement>('.figure canvas')!.getContext('webgl2')!, draw = gl.drawElements
  let n = 0
  gl.drawElements = function (...a: Parameters<typeof draw>) { n++; return draw.apply(gl, a) }
  setTimeout(() => { gl.drawElements = draw; done(n) }, ms)
}), ms)
/** Фигура дошла до позы и стоит. */
const rest = (page: Page) => expect.poll(() => frames(page, 250), {timeout: 15_000}).toBe(0)
const flat = (page: Page) => page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...more: unknown[]) { return /webgl/.test(kind) ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...more) } as never })

test('в намазе фигура сама переходит из позы в позу и потом стоит, не тратя заряд', async ({page}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await open(page, '/namaz/fajr/#r1-qawma')
  await expect(live(page)).toHaveCount(1)
  await rest(page)
  const before = await look(live(page))
  await page.locator('.figure canvas').evaluate(c => { (c as HTMLElement).dataset.same = 'yes' })
  await page.getByRole('button', {name: 'Дальше'}).click()
  await expect(title(page)).toHaveText('Земной поклон')
  await expect(page.getByRole('img', {name: 'Земной поклон, для мужчин'})).toBeVisible()
  expect(await frames(page, 500)).toBeGreaterThan(20)
  await rest(page)
  // холст остался тем же: фигура не мигала и не собиралась заново
  await expect(page.locator('.figure canvas[data-same]')).toHaveCount(1)
  expect((await look(live(page))).equals(before)).toBe(false)
  expect(errors).toEqual([])
})
test('фигуру поворачивают рукой, и шаг от этого не листается, а касание листает', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await open(page, '/namaz/fajr/#r1-ruku')
  await expect(live(page)).toHaveCount(1)
  const before = await look(live(page)), box = (await live(page).boundingBox())!, y = box.y + box.height / 2
  await page.mouse.move(box.x + box.width * 0.4, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.8, y, {steps: 8})
  await page.mouse.up()
  await expect.poll(async () => (await look(live(page))).equals(before)).toBe(false)
  await expect(title(page)).toHaveText('Поясной поклон')
  await page.mouse.click(box.x + box.width * 0.8, y)
  await expect(title(page)).toHaveText('Выпрямление')
})
test('кнопки под фигурой: с другой стороны и ещё раз, шаг остаётся', async ({page}) => {
  await open(page, '/namaz/fajr/#r1-ruku')
  await expect(live(page)).toHaveCount(1)
  await rest(page)
  const before = await look(live(page)), back = page.getByRole('button', {name: 'Сзади'})
  await back.click()
  await expect(back).toHaveAttribute('aria-pressed', 'true')
  await rest(page)
  expect((await look(live(page))).equals(before)).toBe(false)
  // повторное нажатие возвращает лучшую сторону
  await back.click()
  await expect(back).toHaveAttribute('aria-pressed', 'false')
  await rest(page)
  expect((await look(live(page))).equals(before)).toBe(true)
  await page.getByRole('button', {name: 'Ещё раз'}).click()
  expect(await frames(page, 400)).toBeGreaterThan(10)
  await rest(page)
  expect((await look(live(page))).equals(before)).toBe(true)
  await expect(title(page)).toHaveText('Поясной поклон')
})
test('кто просил без движения, видит новую позу сразу', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await open(page, '/namaz/fajr/#r1-qawma')
  await expect(live(page)).toHaveCount(1)
  const before = await look(live(page))
  await page.getByRole('button', {name: 'Дальше'}).click()
  await expect(title(page)).toHaveText('Земной поклон')
  await expect.poll(async () => (await look(live(page))).equals(before)).toBe(false)
  expect(await frames(page, 400)).toBe(0)
})
test('пока не выбрано, стоят обе фигуры; выбор оставляет одну', async ({page}) => {
  await open(page, '/namaz/fajr/', {})
  await expect(live(page)).toHaveCount(2)
  await page.getByRole('radio', {name: 'Для женщин'}).check()
  await expect(live(page)).toHaveCount(1)
  await expect(page.getByRole('img', {name: 'Начальный такбир, для женщин'})).toBeVisible()
})
test('там, где объём не рисуется, остаётся плоский рисунок, и лишних кнопок нет', async ({page}) => {
  await flat(page)
  await open(page, '/namaz/fajr/#r1-ruku')
  await expect(page.locator('.figure')).toHaveCount(1)
  await expect(page.locator('.figure')).toHaveAttribute('data-state', 'still')
  await expect(page.locator('.figure .art svg')).toBeVisible()
  await expect(page.getByRole('button', {name: 'Сзади'})).toHaveCount(0)
  await page.getByRole('button', {name: 'Дальше'}).click()
  await expect(page.getByRole('img', {name: 'Выпрямление, для мужчин'})).toBeVisible()
})
test('в уроке фигура переходит из карточки в карточку', async ({page}) => {
  await open(page, '/urok/prayer-07/')
  await expect(live(page)).toHaveCount(1)
  await page.locator('.figure canvas').evaluate(c => { (c as HTMLElement).dataset.same = 'yes' })
  const was = await title(page).first().innerText()
  await page.getByRole('button', {name: 'Дальше'}).click()
  await expect(title(page).first()).not.toHaveText(was)
  await expect(page.locator('.figure canvas[data-same]')).toHaveCount(1)
})

test('«Движения намаза»: весь утренний намаз по порядку, любое положение открывается', async ({page}) => {
  await open(page, '/namaz/')
  await page.getByRole('link', {name: /Движения намаза/}).click()
  await expect(page).toHaveURL('/namaz/pozy/')
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Движения намаза')
  await expect(live(page)).toHaveCount(1)
  const list = page.getByRole('navigation', {name: 'Все положения по порядку'}).getByRole('button')
  expect((await list.locator('> span:last-child').allInnerTexts()).map(s => s.replace(/\u00ad/g, '').trim())).toEqual(['Начальный такбир', 'Стояние', 'Поясной поклон', 'Выпрямление', 'Земной поклон', 'Сидение между поклонами', 'Второй земной поклон', 'Стояние', 'Поясной поклон', 'Выпрямление', 'Земной поклон', 'Сидение между поклонами', 'Второй земной поклон', 'Последнее сидение', 'Приветствие'])
  await expect(page.getByRole('button', {name: 'Предыдущее положение'})).toBeDisabled()
  await page.getByRole('button', {name: 'Следующее положение'}).click()
  await expect(title(page)).toHaveText('Стояние')
  await list.nth(13).click()
  await expect(title(page)).toHaveText('Последнее сидение')
  await expect(list.nth(13)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Ракаат 2 из 2').first()).toBeVisible()
  await expect(page.getByText(/поднимите указательный палец правой руки/)).toBeVisible()
  await expect(live(page)).toBeInViewport()
  await expect(page.getByRole('link', {name: 'Что здесь говорят'})).toHaveAttribute('href', '/namaz/fajr/#r2-tashahhud')
})
test('«Показать подряд» ведёт фигуру дальше, пока не остановят', async ({page}) => {
  await open(page, '/namaz/pozy/')
  await expect(live(page)).toHaveCount(1)
  await page.getByRole('button', {name: 'Показать подряд'}).click()
  await expect(title(page)).toHaveText('Начальный такбир')
  await expect(title(page)).toHaveText('Стояние', {timeout: 8000})
  await expect(title(page)).toHaveText('Поясной поклон', {timeout: 8000})
  await page.getByRole('button', {name: 'Остановить'}).click()
  await expect(page.getByRole('button', {name: 'Показать подряд'})).toBeVisible()
  await page.waitForTimeout(4500)
  await expect(title(page)).toHaveText('Поясной поклон')
})
for (const [name, width, height] of [['на телефоне', 390, 844], ['на компьютере', 1280, 800]] as const)
  test(`фигура и кнопка показа видны сразу, ${name}`, async ({page}) => {
    await page.setViewportSize({width, height})
    await open(page, '/namaz/pozy/')
    await expect(live(page)).toBeInViewport({ratio: 1})
    await expect(page.getByRole('button', {name: 'Показать подряд'})).toBeInViewport({ratio: 1})
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
test('по-кыргызски страница называется и говорит по-кыргызски', async ({page}) => {
  await open(page, '/ky/namaz/pozy/')
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Намаздын кыймылдары')
  await expect(live(page)).toHaveCount(1)
  await expect(page.getByRole('button', {name: 'Иретин көрсөтүү'})).toBeVisible()
  await expect(page.getByRole('button', {name: 'Арты'})).toBeVisible()
})
for (const lang of ['', '/ky'])
  test(`на узком телефоне подписи помещаются в свои кнопки${lang && ', по-кыргызски'}`, async ({page}) => {
    await page.setViewportSize({width: 360, height: 740})
    await open(page, `${lang}/namaz/pozy/`)
    await expect(live(page)).toHaveCount(1)
    // слово не выходит за края своей кнопки, кнопки не заходят друг на друга и не выходят за карточку
    const wrong = await page.evaluate(() => {
      const card = document.querySelector('.moves-view')!.getBoundingClientRect(), bad: string[] = [], mid = (r: DOMRect) => Math.round(r.top + r.height / 2), tools = [...document.querySelectorAll<HTMLElement>('.figure-tools button')]
      for (const b of [...tools, ...document.querySelectorAll<HTMLElement>('.moves nav button, .moves-play .btn')]) {
        const r = document.createRange(), box = b.getBoundingClientRect()
        r.selectNodeContents(b)
        for (const q of r.getClientRects()) if (q.left < box.left - 0.5 || q.right > box.right + 0.5) bad.push(`слово: ${b.innerText}`)
      }
      tools.forEach((b, i) => {
        const p = b.getBoundingClientRect(), n = tools[i + 1]?.getBoundingClientRect()
        if (p.left < card.left || p.right > card.right) bad.push(`край: ${b.innerText}`)
        if (n && mid(n) === mid(p) && n.left < p.right - 0.5) bad.push(`рядом: ${b.innerText}`)
      })
      if (new Set(tools.map(b => mid(b.getBoundingClientRect()))).size > 1) bad.push('кнопки под фигурой в два ряда')
      if (document.querySelector('.moves-play .btn')!.getBoundingClientRect().height > 56) bad.push('подпись кнопки показа в две строки')
      return bad
    })
    expect(wrong).toEqual([])
  })
test('открытая сборка: пока имам не посмотрел фигуру, её нет', async ({page}) => {
  await open(page, 'http://localhost:4174/namaz/pozy/')
  await expect(page.getByText('Движения появятся здесь после проверки.')).toBeVisible()
  await expect(page.locator('.figure')).toHaveCount(0)
  await page.goto('http://localhost:4174/namaz/')
  await expect(page.getByRole('heading', {level: 1})).toBeVisible()
  await expect(page.getByRole('link', {name: /Движения намаза/})).toHaveCount(0)
})
