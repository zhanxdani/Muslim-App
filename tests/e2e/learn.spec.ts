import {expect, test, type Page} from '@playwright/test'
import {loadContent} from '../../src/content/load'
import {loadQuran} from '../../src/content/quran'
import {t as ky} from '../../src/i18n/ky'
import {t} from '../../src/i18n/ru'
import {mushaf} from '../../src/quran/mushaf'
import {saved, seed} from './helpers'

test.use({timezoneId: 'Asia/Bishkek'})
const {learn} = loadContent('preview'), {suras} = loadQuran('preview')!, l = t.learn
const main = (page: Page) => page.getByTestId('main'), card = (page: Page) => page.getByTestId('learn')
async function open(page: Page, path: string, p: object = {}, at = '2027-01-02T12:00') {
  await page.clock.setFixedTime(new Date(`${at}:00+06:00`))
  await page.route('https://api.muftyat.kz/**', r => r.abort())
  await seed(page, {cityId: 72, ...p})
  await page.goto(path)
  await expect(page.locator('[data-wait=yes]')).toHaveCount(0)
}
const press = async (page: Page, times = 1) => { for (let i = 0; i < times; i++) await main(page).click() }
const title = (page: Page, text: string) => expect(page.getByRole('heading', {level: 2, name: text, exact: true})).toBeVisible()
const known = (n: number, step: number, day: string) => ({n, step, day})
const arabic = (page: Page) => page.locator('.verse .arabic').first()
/** Один аят от чтения до «Всё верно» по памяти. */
async function ayah(page: Page, a: number) {
  await title(page, l.read(a)); await press(page, 3)
  await title(page, l.gaps(a)); await press(page, 2)
  await title(page, l.heart(a)); await press(page, 2)
  if (a > 1) { await title(page, l.join(a)); await press(page, a + 1) }
}

test('список: суры из уроков намаза впереди, у каждой видно, сколько выучено', async ({page}) => {
  await open(page, '/koran/', {learn: {1: known(7, 0, '2027-01-01'), 112: known(2, 0, '2027-01-02'), 108: known(3, 2, '2027-01-02')}})
  await page.getByRole('link', {name: l.title}).click()
  await expect(page).toHaveURL('/koran/naizust/')
  const first = page.locator('section', {has: page.getByRole('heading', {name: l.first})}), more = page.locator('section', {has: page.getByRole('heading', {name: l.more})})
  await expect(first.getByRole('link')).toHaveCount(learn!.suras.filter(s => s.lesson).length)
  await expect(more.getByRole('link')).toHaveCount(learn!.suras.filter(s => !s.lesson).length)
  await expect(page.locator('a[href="/koran/naizust/1/"]')).toContainText('7 аятов. Пора повторить')
  await expect(page.locator('a[href="/koran/naizust/112/"]')).toContainText('4 аята. Выучено 2 из 4')
  await expect(page.locator('a[href="/koran/naizust/108/"]')).toContainText('3 аята. Повторить через 7 дней')
  await expect(page.locator('a[href="/koran/naizust/105/"] .told')).toHaveText('5 аятов')
  for (const tip of learn!.tips) await expect(page.getByText(tip.text)).toBeVisible()
  await page.getByRole('link', {name: 'Коран, 73:4'}).click()
  await page.getByRole('link', {name: t.quran.backTo}).click()
  await expect(page).toHaveURL('/koran/naizust/')
})

test('аят: прочитать трижды, вспомнить закрытые слова, сказать по памяти', async ({page}) => {
  await open(page, '/koran/naizust/112/')
  const text = loadQuran('preview')!.packs.get(suras[111]!.pack)![112]!, words = text[0]![0].split(' ')
  await title(page, l.read(1))
  await expect(arabic(page)).toContainText(words.map(mushaf).join(' '))
  await expect(page.locator('.basmala-line .arabic')).toBeVisible()
  await press(page, 2)
  await expect(page.locator('.reads i[data-on]')).toHaveCount(2)
  await expect(page.getByRole('status')).toHaveText(l.reads(2, 3))
  await press(page)
  await title(page, l.gaps(1))
  const veils = page.locator('button.veil'), letters = page.locator('.verse .lines .veil')
  await expect(veils).toHaveCount(2)
  await expect(letters).toHaveCount(2)
  // закрытое слово не прочитать и вслух: для читающих с экрана это «закрытое слово»
  await expect(page.getByRole('button', {name: l.hidden(2)})).toBeVisible()
  await veils.first().click()
  await expect(veils.first()).toHaveText(mushaf(words[1]!))
  await expect(letters.first()).toHaveAttribute('data-open', 'true')
  await expect(page.getByText(text[0]![1])).toBeVisible()
  await press(page)
  // теперь закрыты те слова, что были открыты
  await expect(page.getByRole('button', {name: l.hidden(1)})).toBeVisible()
  await expect(page.getByRole('button', {name: l.hidden(3)})).toBeVisible()
  await press(page)
  await title(page, l.heart(1))
  await expect(veils).toHaveCount(words.length)
  await press(page)
  await expect(page.locator('button.veil[data-open]')).toHaveCount(words.length)
  await expect(arabic(page)).toContainText(words.map(mushaf).join(' '))
  await page.getByRole('button', {name: l.once}).click()
  await title(page, l.gaps(1))
  await press(page, 4)
  await title(page, l.ayahDone(1))
  expect((await saved(page)).learn).toEqual({112: known(1, 0, '2027-01-02')})
})

test('вся сура за один раз: выучена, за это нет ни опыта, ни дня в серии', async ({page}) => {
  await open(page, '/koran/naizust/108/')
  for (const a of [1, 2, 3]) { await ayah(page, a); if (a < 3) { await title(page, l.ayahDone(a)); await press(page) } }
  await title(page, l.learned)
  await expect(card(page)).toContainText('Повторим её завтра.')
  await expect(page.locator('.shamsa[data-full]')).toBeVisible()
  expect(await saved(page)).toMatchObject({learn: {108: known(3, 0, '2027-01-02')}, xp: 0, days: []})
  await page.getByRole('link', {name: l.list}).click()
  await expect(page.locator('a[href="/koran/naizust/108/"]')).toContainText('Повторить завтра')
})

test('на другой день занятие начинается с того, что уже выучено', async ({page}) => {
  await open(page, '/koran/naizust/112/', {learn: {112: known(2, 0, '2027-01-01')}})
  await title(page, l.join(2))
  await expect(page.locator('.chain li')).toHaveCount(2)
  await expect(page.locator('.chain .verse')).toHaveCount(0)
  await press(page, 2)
  await expect(page.locator('.chain .verse')).toHaveCount(2)
  await page.getByRole('button', {name: l.once}).click()
  await expect(page.locator('.chain .verse')).toHaveCount(0)
  await press(page, 3)
  await title(page, l.read(3))
  await page.getByRole('link', {name: l.close}).click()
  await expect(page).toHaveURL('/koran/naizust/')
  // недоученный аят не засчитан
  expect((await saved(page)).learn).toEqual({112: known(2, 0, '2027-01-01')})
})
test('выучен один аят: вспоминают его, а не «аяты 1–1»', async ({page}) => {
  await open(page, '/koran/naizust/112/', {learn: {112: known(1, 0, '2027-01-01')}})
  await title(page, l.heart(1))
})

test('повторение без запинок отодвигает срок, на главной об этом напоминают только в нужный день', async ({page}) => {
  await open(page, '/', {learn: {112: known(4, 1, '2026-12-30')}})
  const strip = page.getByRole('link', {name: l.dueTitle})
  await expect(strip).toContainText('Аль-Ихляс')
  await strip.click()
  await expect(page).toHaveURL('/koran/naizust/112/')
  await title(page, l.review)
  await press(page, 4)
  await expect(page.locator('.chain .verse')).toHaveCount(4)
  await press(page)
  await title(page, l.recalled)
  await expect(card(page)).toContainText('Повторим её через 7 дней.')
  expect((await saved(page)).learn).toEqual({112: known(4, 2, '2027-01-02')})
  await page.goto('/')
  await expect(page.getByRole('link', {name: t.dua.strip.zikr}).or(page.locator('.strips a')).first()).toBeVisible()
  await expect(strip).toHaveCount(0)
})
test('две суры к повторению: строка на главной ведёт к списку', async ({page}) => {
  await open(page, '/', {learn: {112: known(4, 0, '2026-12-30'), 108: known(3, 0, '2026-12-30')}})
  const strip = page.getByRole('link', {name: l.dueTitle})
  await expect(strip).toContainText('и ещё 1')
  await expect(strip).toHaveAttribute('href', '/koran/naizust/')
})
test('запинка: отмеченный аят проходят отдельно, сура вернётся завтра', async ({page}) => {
  await open(page, '/koran/naizust/108/', {learn: {108: known(3, 3, '2026-12-01')}})
  await press(page, 3)
  const mark = page.getByRole('button', {name: l.markAyah(2)})
  await mark.click()
  await expect(mark).toHaveAttribute('aria-pressed', 'true')
  await press(page)
  await title(page, l.read(2)); await press(page, 3)
  await title(page, l.gaps(2)); await press(page)
  await title(page, l.heart(2)); await press(page, 2)
  await title(page, l.worked)
  await expect(card(page)).toContainText('Повторим её завтра.')
  expect((await saved(page)).learn).toEqual({108: known(3, 0, '2027-01-02')})
})

test('занятие проходится с клавиатуры', async ({page}) => {
  await open(page, '/koran/naizust/112/')
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('heading', {level: 2, name: l.gaps(1)})).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.locator('button.veil').first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('button.veil').first()).toHaveAttribute('data-open', 'true')
  await page.keyboard.press('ArrowLeft')
  await title(page, l.read(1))
})

test('уроки о сурах ведут к заучиванию', async ({page}) => {
  for (const [id, href] of [['prayer-05', '/koran/naizust/1/'], ['prayer-06', '/koran/naizust/']] as const) expect(learn!.suras.filter(s => s.lesson === id).length > 1 ? '/koran/naizust/' : `/koran/naizust/${learn!.suras.find(s => s.lesson === id)?.n}/`).toBe(href)
  const lesson = loadContent('preview').lessons.find(x => x.id === 'prayer-05')!
  await open(page, '/urok/prayer-05/')
  for (const _ of lesson.cards) await page.getByRole('button', {name: t.next}).click()
  for (const q of lesson.questions) {
    await page.getByRole('button', {name: q.options[q.answer]!, exact: true}).click()
    await page.getByRole('button', {name: t.next}).click()
  }
  await expect(page.getByRole('link', {name: l.fromLesson})).toHaveAttribute('href', '/koran/naizust/1/')
})

test('по-кыргызски: те же аяты, слова и кнопки свои, выученное общее', async ({page}) => {
  await open(page, '/ky/koran/naizust/112/', {lang: 'ky', learn: {112: known(2, 0, '2027-01-02')}})
  await expect(page.getByRole('heading', {level: 2})).toHaveText(ky.learn.read(3))
  await expect(page.locator('.gist')).toContainText('Ал туубаган жана да туулбаган!')
  await expect(page.locator('.verse .lines')).toHaveText('Лям ялид ва лям юуляд.')
})

for (const [width, scale] of [[340, 1], [390, 1.4]] as const)
  test(`ничего не вылезает: ширина ${width}, буквы ×${scale}`, async ({page}) => {
    await page.setViewportSize({width, height: 780})
    await open(page, '/koran/naizust/', {scale, ayahSize: 4, learn: {1: known(7, 0, '2027-01-01')}})
    // шаг приезжает сбоку: меряем, когда он уже на месте
    const fits = () => expect.poll(() => page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.folio,.learn,.verse,.btn')].map(e => e.scrollWidth - e.clientWidth)].filter(x => x > 1))).toEqual([])
    await fits()
    for (const n of [1, 107, 110]) { await page.goto(`/koran/naizust/${n}/`); await expect(page.locator('[data-wait=yes]')).toHaveCount(0); await fits(); await press(page, 3); await fits() }
  })
test('в открытой сборке без отметки имама заучивания нет', async ({page}) => {
  await page.goto('http://localhost:4174/koran/naizust/')
  await expect(page.getByText(l.soon)).toBeVisible()
  expect((await page.goto('http://localhost:4174/koran/naizust/112/'))!.status()).toBe(404)
})
