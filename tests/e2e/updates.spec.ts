import {expect, test, type Page} from '@playwright/test'
import {saved, seed} from './helpers'
import {before, drop, later, site, stored} from './versions'

test.use({serviceWorkers: 'allow'})
test.describe.configure({timeout: 60_000})
let next = '', old = ''
test.beforeAll(async () => { next = await later('2'); old = before() })
test.afterAll(() => drop(next, old))

const version = (page: Page, v: string) => expect(page.locator(`html[data-version="${v}"]`))
/** Человек свернул приложение и снова открыл его. */
const comeBack = (page: Page) => page.evaluate(() => {
  for (const state of ['hidden', 'visible']) { Object.defineProperty(document, 'visibilityState', {value: state, configurable: true}); document.dispatchEvent(new Event('visibilitychange')) }
})
const loads = (page: Page) => { const n = {is: 0}; page.on('load', () => n.is++); return n }

test('телефон со старой версией сам переходит на новую, ничего нажимать не нужно', async ({page}) => {
  const s = site(old)
  try {
    await seed(page, {done: {'purity-01': '2026-12-20'}})
    await page.goto(s.base)
    await page.evaluate(() => navigator.serviceWorker.ready)
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    s.dir = next
    // файлы запаса не доходят вовсе: новая версия не должна от них зависеть
    s.broken = path => path.startsWith('/zapas/')
    await page.goto(s.base)
    await version(page, '2').toHaveCount(1, {timeout: 10_000})
    expect((await saved(page)).done).toEqual({'purity-01': '2026-12-20'})
    await page.getByRole('navigation').getByRole('link', {name: 'Намаз'}).click()
    await expect(page).toHaveURL(/namaz/)
    await version(page, '2').toHaveCount(1)
    // а когда связь наладилась, сайт ложится в запас, и прежний запас убирается
    s.broken = () => false
    await page.reload()
    await stored(page)
    expect(await page.evaluate(() => caches.keys())).toEqual(['zapas'])
  } finally { s.close() }
})

test('переход со старой версии не прерывает урок', async ({page}) => {
  const s = site(old)
  try {
    await seed(page, {})
    await page.goto(s.base)
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    s.dir = next
    const n = loads(page)
    await page.goto(`${s.base}/urok/purity-02/`)
    await expect.poll(() => page.evaluate(() => caches.has('zapas')), {timeout: 10_000}).toBe(true)
    await page.waitForTimeout(1_000)
    expect(n.is).toBe(1)
    await page.getByRole('link', {name: 'Закрыть урок'}).click()
    await version(page, '2').toHaveCount(1)
  } finally { s.close() }
})

test('служба, которая раздаёт страницы, с новой версией сайта не меняется: переходу не на чем зависнуть', async ({page, context}) => {
  const s = site('out')
  try {
    await seed(page, {})
    await page.goto(s.base)
    await stored(page)
    const more: string[] = []
    context.on('serviceworker', w => more.push(w.url()))
    s.dir = next
    await page.goto(s.base)
    await version(page, '2').toHaveCount(1)
    await stored(page)
    expect(more).toEqual([])
  } finally { s.close() }
})

test('открыли сайт после выкладки: сразу новая версия', async ({page}) => {
  const s = site('out')
  try {
    await seed(page, {})
    await page.goto(s.base)
    await stored(page)
    s.dir = next
    await page.goto(s.base, {waitUntil: 'commit'})
    await version(page, '2').toHaveCount(1, {timeout: 2_000})
  } finally { s.close() }
})

test('вернулись в открытое приложение: новая версия показывается сама и один раз', async ({page}) => {
  const s = site('out')
  try {
    await seed(page, {})
    await page.goto(s.base)
    await stored(page)
    const n = loads(page)
    await comeBack(page)
    await page.waitForTimeout(500)
    expect(n.is, 'новой версии нет: страница не перезагружается').toBe(0)
    s.dir = next
    await comeBack(page)
    await version(page, '2').toHaveCount(1, {timeout: 10_000})
    await stored(page)
    await comeBack(page)
    await page.waitForTimeout(500)
    expect(n.is).toBe(1)
  } finally { s.close() }
})

test('человек уже пользуется экраном: новая версия приходит со следующей страницей', async ({page}) => {
  const s = site('out')
  try {
    await seed(page, {})
    await page.goto(s.base)
    await stored(page)
    const n = loads(page)
    await comeBack(page)
    await page.mouse.wheel(0, 200)
    s.dir = next
    s.asked.length = 0
    await page.evaluate(() => dispatchEvent(new Event('online')))
    await expect.poll(() => s.asked).toContain('/zapas/now.json')
    await page.waitForTimeout(500)
    expect(n.is).toBe(0)
    await page.getByRole('navigation').getByRole('link', {name: 'Намаз'}).click()
    await expect(page).toHaveURL(/namaz/)
    await version(page, '2').toHaveCount(1)
  } finally { s.close() }
})

test('урок не прерывается, новая версия приходит после него', async ({page}) => {
  const s = site('out')
  try {
    await seed(page, {})
    await page.goto(`${s.base}/urok/purity-02/`)
    await stored(page)
    const n = loads(page)
    s.dir = next
    await comeBack(page)
    await page.waitForTimeout(2_000)
    expect(n.is).toBe(0)
    await page.getByRole('button', {name: 'Дальше'}).click()
    await page.getByRole('link', {name: 'Закрыть урок'}).click()
    await version(page, '2').toHaveCount(1)
    expect((await saved(page)).at['purity-02']).toBe(1)
  } finally { s.close() }
})

test('запас докачивается с того же места и не качается заново', async ({page}) => {
  const s = site('out')
  let given = 0
  s.broken = path => path.startsWith('/zapas/') && ++given > 6
  try {
    await seed(page, {})
    await page.goto(s.base)
    await expect.poll(() => given).toBeGreaterThan(6)
    await page.waitForTimeout(500)
    const got = await page.evaluate(() => caches.open('zapas').then(c => c.keys()).then(k => k.map(r => new URL(r.url).pathname).filter(p => p.startsWith('/zapas/'))))
    expect(got.length).toBeGreaterThan(2)
    s.broken = () => false
    s.asked.length = 0
    await comeBack(page)
    await stored(page)
    expect(s.asked.filter(p => got.includes(p))).toEqual([])
  } finally { s.close() }
})

test('новая версия ещё не докачалась, а связь пропала: сайт открывается из прежнего запаса', async ({page, context}) => {
  const s = site('out')
  try {
    await seed(page, {})
    await page.goto(s.base)
    await stored(page)
    s.dir = next
    s.broken = path => path.startsWith('/zapas/')
    await page.goto(s.base)
    await version(page, '2').toHaveCount(1)
    await page.waitForTimeout(3_000)
    await context.setOffline(true)
    await page.goto(`${s.base}/koran/`)
    await page.getByRole('link', {name: /Аль-Кахф/}).click()
    await expect(page.getByRole('article', {name: 'Аят 1', exact: true})).toBeVisible()
    await page.goto(`${s.base}/urok/purity-02/`)
    await expect(page.getByRole('button', {name: 'Дальше'})).toBeVisible()
  } finally { s.close() }
})

test('связь еле живая: через три секунды открывается страница из запаса', async ({page, context}) => {
  const s = site('out')
  try {
    await seed(page, {})
    await page.goto(s.base)
    await stored(page)
    await context.route(`${s.base}/vremya/`, () => {}) // ответа нет и отказа нет
    await page.goto(`${s.base}/vremya/`, {timeout: 9_000})
    await expect(page.getByRole('heading', {level: 1})).toBeVisible()
  } finally { s.close() }
})
