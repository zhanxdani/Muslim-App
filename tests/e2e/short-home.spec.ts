import {expect, test, type Page} from '@playwright/test'
import {loadContent} from '../../src/content/load'
import {t as ky} from '../../src/i18n/ky'
import {LOOKS, saved, seed} from './helpers'

// главную не надо листать через все ступени: текущая раскрыта дорогой, остальные свёрнуты в полоски
const {lessons} = loadContent('preview'), doneIn = (...stages: string[]) => Object.fromEntries(lessons.filter(l => stages.includes(l.stage)).map(l => [l.id, '2026-12-22']))
const stage = (page: Page, name: string) => page.getByRole('region', {name, exact: true}), head = (page: Page, name: string) => stage(page, name).getByRole('button', {name, exact: true})
const opened = (page: Page) => page.locator('.world button[aria-expanded=true]')
test.use({viewport: {width: 390, height: 844}})

for (const look of LOOKS) test(`раскрыта только ступень, где человек сейчас, ${look}`, async ({page}) => {
  await seed(page, {look, cityId: 20001, done: {...doneIn('intro'), 'faith-01': '2026-12-22'}, tests: {intro: '2026-12-22'}})
  await page.goto('/')
  await expect(opened(page)).toHaveText(['Вера'])
  await expect(stage(page, 'Вера').getByRole('link', {name: 'Ангелы'})).toBeVisible()
  await expect(stage(page, 'Знакомство')).toContainText('Пройдена')
  await expect(stage(page, 'Чистота')).toContainText('0 из 7')
  for (const name of ['Знакомство', 'Чистота', 'Намаз', 'Жизнь мусульманина']) { await expect(stage(page, name).getByRole('link')).toHaveCount(0); expect((await stage(page, name).boundingBox())!.height, name).toBeLessThan(150) }
  expect(await page.evaluate(() => document.documentElement.scrollHeight / innerHeight), 'экранов на странице').toBeLessThan(3.6)
})
test('полоска раскрывается касанием в любом месте, дорога видна сразу, второе касание сворачивает', async ({page}) => {
  await seed(page, {cityId: 20001})
  await page.goto('/')
  await expect(opened(page)).toHaveText(['Знакомство'])
  const band = (await stage(page, 'Намаз').boundingBox())!
  await stage(page, 'Намаз').click({position: {x: band.width - 60, y: band.height / 2}})
  await expect(head(page, 'Намаз')).toHaveAttribute('aria-expanded', 'true')
  await expect(stage(page, 'Намаз').getByRole('link').first()).toBeInViewport()
  await expect(stage(page, 'Намаз').getByRole('link')).toHaveCount(lessons.filter(l => l.stage === 'prayer').length + 1)
  await head(page, 'Намаз').click()
  await expect(head(page, 'Намаз')).toHaveAttribute('aria-expanded', 'false')
  await expect(head(page, 'Намаз')).toBeInViewport()
  await expect(stage(page, 'Намаз').getByRole('link')).toHaveCount(0)
})
test('полоска раскрывается с клавиатуры, фокус остаётся на ней', async ({page}) => {
  await seed(page, {cityId: 20001})
  await page.goto('/')
  await expect(opened(page)).toHaveCount(1)
  await head(page, 'Чистота').focus()
  await page.keyboard.press('Enter')
  await expect(head(page, 'Чистота')).toBeFocused()
  await expect(stage(page, 'Чистота').getByRole('link').first()).toBeVisible()
})
test('из урока возвращаемся туда же: раскрытая ступень остаётся раскрытой', async ({page}) => {
  await seed(page, {cityId: 20001})
  await page.goto('/')
  await expect(opened(page)).toHaveCount(1)
  await head(page, 'Жизнь мусульманина').click()
  const link = stage(page, 'Жизнь мусульманина').getByRole('link').nth(2)
  // экран ещё едет к раскрытой ступени: ждём, пока остановится
  await page.waitForFunction(() => new Promise(ok => { const y = scrollY; setTimeout(() => ok(scrollY === y && y > 0), 200) }))
  await link.scrollIntoViewIfNeeded()
  await link.click()
  await expect(page).toHaveURL(/\/urok\/life-03\/$/)
  await page.goBack()
  await expect(head(page, 'Жизнь мусульманина')).toHaveAttribute('aria-expanded', 'true')
  await expect(link).toBeInViewport()
  expect(Object.keys((await saved(page)).done ?? {})).toEqual([])
})
test('медленный телефон: из урока возвращаемся на то же место главной, вперёд тоже', async ({page}) => {
  await seed(page, {cityId: 20001})
  await page.goto('/')
  await expect(opened(page)).toHaveCount(1)
  await head(page, 'Жизнь мусульманина').click()
  const link = stage(page, 'Жизнь мусульманина').getByRole('link').nth(2)
  // экран ещё едет к раскрытой ступени: ждём, пока остановится
  await page.waitForFunction(() => new Promise(ok => { const y = scrollY; setTimeout(() => ok(scrollY === y && y > 0), 200) }))
  await link.scrollIntoViewIfNeeded()
  const y = await page.evaluate(() => scrollY)
  // страница меняется не сразу: браузер успевает прокрутить ещё старую, короткую
  await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', {rate: 8})
  await link.click()
  await expect(page).toHaveURL(/\/urok\/life-03\/$/)
  await page.goBack()
  await expect(head(page, 'Жизнь мусульманина')).toHaveAttribute('aria-expanded', 'true')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(y)
  await page.goForward()
  await expect(page.getByTestId('main').or(page.getByRole('button', {name: 'Дальше'})).first()).toBeVisible()
  await page.goBack()
  await expect(head(page, 'Жизнь мусульманина')).toBeAttached()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(y)
})
test('уроки пройдены, проверка осталась: попасть на неё можно прямо с полоски', async ({page}) => {
  await seed(page, {cityId: 20001, done: doneIn('intro')})
  await page.goto('/')
  await expect(opened(page)).toHaveText(['Вера'])
  await stage(page, 'Знакомство').getByRole('link', {name: 'Проверить себя'}).click()
  await expect(page).toHaveURL('/stupen/intro/proverka/')
})
test('пройдено всё: свёрнуты все ступени, каждую можно раскрыть', async ({page}) => {
  const all = ['intro', 'faith', 'purity', 'prayer', 'life']
  await seed(page, {cityId: 20001, done: doneIn(...all), tests: Object.fromEntries(all.map(s => [s, '2026-12-22']))})
  await page.goto('/')
  await expect(page.getByRole('heading', {name: 'Все готовые уроки пройдены'})).toBeVisible()
  await expect(opened(page)).toHaveCount(0)
  await head(page, 'Чистота').click()
  await expect(stage(page, 'Чистота').getByRole('link', {name: /Четыре/})).toContainText('пройден')
})
test('спокойный вид: шесть времён намаза помещаются на первый экран вместе с началом урока', async ({page}) => {
  await seed(page, {look: 'calm', cityId: 20001})
  await page.goto('/')
  const tabs = (await page.getByRole('navigation').boundingBox())!.y
  expect((await page.locator('.times-list').boundingBox())!.y + (await page.locator('.times-list').boundingBox())!.height).toBeLessThan(tabs)
  expect((await page.locator('.next').boundingBox())!.y).toBeLessThan(tabs - 20)
})
test('по-кыргызски и на узком телефоне слова не наезжают на рисунок', async ({page}) => {
  await page.setViewportSize({width: 340, height: 700})
  for (const [url, done] of [['/', 'Жизнь мусульманина'], ['/ky/', ky.stages.life]] as const) {
    await seed(page, {cityId: 20001, done: doneIn('intro', 'purity'), tests: {intro: '2026-12-22'}})
    await page.goto(url)
    await expect(opened(page)).toHaveCount(1)
    for (const band of await page.locator('.world:not([data-open])').all()) {
      const art = (await band.locator('.vista').boundingBox())!, right = await band.locator('h2, .stage-head p').evaluateAll(all => Math.max(...all.map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right })))
      expect(right, `${url} ${await band.locator('h2').innerText()}`).toBeLessThan(art.x + art.width * .25)
    }
    await expect(stage(page, done)).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(340)
  }
})
test('крупный текст на узком телефоне: названия времён не вылезают из своих клеток', async ({page}) => {
  await page.setViewportSize({width: 340, height: 700})
  for (const scale of [1, 1.3]) for (const url of ['/', '/ky/']) {
    await page.goto('/net-takoy/')
    await page.evaluate(scale => localStorage.setItem('put.v1', JSON.stringify({v: 1, met: true, cityId: 20001, look: 'calm', scale})), scale)
    await page.goto(url)
    const cells = page.locator('.times-list li')
    await expect(cells).toHaveCount(6)
    const out = await cells.evaluateAll(all => all.flatMap(li => { const box = li.getBoundingClientRect(); return [...li.children].filter(e => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return b.left < box.left || b.right > box.right }).map(e => e.textContent) }))
    expect(out, `${url} ${scale}`).toEqual([])
  }
})
