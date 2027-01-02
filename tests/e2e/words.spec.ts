import {expect, test, type Page} from '@playwright/test'
import {loadContent} from '../../src/content/load'
import {spell} from '../../src/content/words'
import {t as ky} from '../../src/i18n/ky'
import {t} from '../../src/i18n/ru'
import {mushaf} from '../../src/quran/mushaf'
import {saved, seed} from './helpers'

test.use({timezoneId: 'Asia/Bishkek'})
const c = loadContent('preview'), all = spell(c.words!, c.guides, c.duas), w = t.words, l = t.learn
const main = (page: Page) => page.getByTestId('main')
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

test('список идёт по порядку намаза, суры стоят на своих местах', async ({page}) => {
  await open(page, '/namaz/', {learn: {takbir: known(1, 0, '2027-01-01'), sana: known(2, 0, '2027-01-02'), 1: known(7, 2, '2027-01-02')}})
  await page.getByRole('link', {name: w.title}).click()
  await expect(page).toHaveURL('/namaz/naizust/')
  const hrefs = await page.locator('.stance a').evaluateAll(a => a.map(x => x.getAttribute('href')!.split('/').slice(1, -1).join('/')))
  const own = (ids: string[]) => ids.map(id => `namaz/naizust/${id}`)
  expect(hrefs).toEqual([...own(['takbir', 'sana', 'taawwuz']), 'koran/naizust/1', 'koran/naizust/108', ...own(['ruku', 'qawma', 'sujud', 'tashahhud', 'salawat', 'dua', 'salam', 'qunut', 'antassalam', 'tahlil', 'ainni'])])
  await expect(page.locator('a[href="/namaz/naizust/takbir/"]')).toContainText('1 строка. Пора повторить')
  await expect(page.locator('a[href="/namaz/naizust/sana/"]')).toContainText('3 строки. Выучено 2 из 3')
  await expect(page.locator('a[href="/koran/naizust/1/"]')).toContainText('7 аятов. Повторить через 7 дней')
  await page.getByRole('link', {name: l.title}).click()
  await expect(page).toHaveURL('/koran/naizust/')
  await page.getByRole('link', {name: w.title}).click()
  await expect(page).toHaveURL('/namaz/naizust/')
})
test('одна строка: без номеров, без знака конца аята, с позой', async ({page}) => {
  await open(page, '/namaz/naizust/ruku/')
  const [part] = all.find(x => x.id === 'ruku')!.parts
  await title(page, w.read(1, 1))
  await expect(page.locator('.verse .arabic')).toHaveText(mushaf(part!.arabic))
  await expect(page.locator('.end-sign')).toHaveCount(0)
  await expect(page.locator('.basmala-line')).toHaveCount(0)
  await expect(page.locator('.view .poses .art')).toHaveCount(2)
  await expect(page.locator('.gist')).toHaveText(part!.sense)
  await press(page, 3); await title(page, w.gaps(1, 1))
  await expect(page.locator('button.veil')).toHaveCount(1)
  await press(page, 2); await title(page, w.heart(1, 1))
  await expect(page.locator('button.veil')).toHaveCount(3)
  await press(page, 2); await title(page, w.learned)
  await expect(page.getByTestId('learn')).toContainText('Повторим их завтра.')
  expect(await saved(page)).toMatchObject({learn: {ruku: known(1, 0, '2027-01-02')}, xp: 0, days: []})
  await page.getByRole('link', {name: w.inPrayer}).click()
  await expect(page).toHaveURL('/namaz/fajr/#r1-ruku')
  await title(page, 'Поясной поклон')
})
test('несколько строк: вторая начинается с чтения, потом обе подряд', async ({page}) => {
  await open(page, '/namaz/naizust/qawma/')
  await title(page, w.read(1, 2)); await press(page, 7)
  await title(page, w.ayahDone(1))
  await expect(page.getByTestId('learn')).toContainText('Осталось: 1 строка.')
  await press(page)
  await title(page, w.read(2, 2)); await press(page, 7)
  await title(page, w.join(2))
  await expect(page.locator('.closed')).toHaveText([w.line(1), w.line(2)])
  await press(page, 3)
  await title(page, w.learned)
  expect((await saved(page)).learn).toEqual({qawma: known(2, 0, '2027-01-02')})
})
test('ташаххуд целиком: пять строк складываются в те же слова, что в намазе', async ({page}) => {
  await open(page, '/namaz/naizust/tashahhud/', {learn: {tashahhud: known(5, 0, '2027-01-01')}})
  await title(page, w.review)
  await press(page, 5)
  const from = c.guides.find(g => g.id === 'fajr')!.steps.find(s => s.id === 'r2-tashahhud')!
  const shown = (await page.locator('.chain .arabic').allInnerTexts()).map(s => s.trim()).join(' ')
  expect(shown.replace(/\s+/g, ' ')).toBe(mushaf(from.arabic).replace(/\s+/g, ' '))
  await page.getByRole('button', {name: w.markAyah(4)}).click()
  await press(page)
  await title(page, w.read(4, 5)); await press(page, 3)
  await title(page, w.gaps(4, 5)); await press(page)
  await title(page, w.heart(4, 5)); await press(page, 2)
  await title(page, l.worked)
  expect((await saved(page)).learn).toEqual({tashahhud: known(5, 0, '2027-01-02')})
})
test('из шага намаза: «Выучить наизусть» открывает эти слова, «Назад» возвращает на тот же шаг', async ({page}) => {
  await open(page, '/namaz/fajr/#r1-sana')
  await page.getByRole('link', {name: l.fromLesson}).click()
  await expect(page).toHaveURL('/namaz/naizust/sana/')
  await page.goBack()
  await title(page, 'Стояние: восхваление')
  await page.goto('/namaz/witr/#r3-sura')
  await expect(page.getByRole('link', {name: l.fromLesson})).toHaveAttribute('href', '/koran/naizust/113/')
  await page.goto('/namaz/witr/#r3-qunut')
  await expect(page.getByRole('link', {name: l.fromLesson})).toHaveAttribute('href', '/namaz/naizust/qunut/')
})
for (const g of c.guides) test(`на каждом шаге есть, где это выучить: ${g.id}`, async ({page}) => {
  // здесь важны ссылки, а не движение фигуры: шагов до сорока
  await page.emulateMedia({reducedMotion: 'reduce'})
  await open(page, `/namaz/${g.id}/`)
  for (const s of g.steps) {
    await title(page, s.title)
    await expect(page.getByRole('link', {name: l.fromLesson}), s.id).toHaveCount(1)
    if (s !== g.steps.at(-1)) await page.getByRole('button', {name: t.next}).click()
  }
})
test('главная напоминает о словах в нужный день', async ({page}) => {
  await open(page, '/', {learn: {sana: known(3, 0, '2027-01-01'), qunut: known(4, 0, '2026-12-01')}})
  const strip = page.getByRole('link', {name: w.dueTitle})
  await expect(strip).toContainText('Стояние: восхваление')
  await expect(strip).toHaveAttribute('href', '/namaz/naizust/sana/')
})
test('двое слов к повторению: строка ведёт к списку', async ({page}) => {
  await open(page, '/', {learn: {sana: known(3, 0, '2027-01-01'), ruku: known(1, 0, '2027-01-01')}})
  const strip = page.getByRole('link', {name: w.dueTitle})
  await expect(strip).toContainText('и ещё 1')
  await expect(strip).toHaveAttribute('href', '/namaz/naizust/')
})
test('пора вспомнить и суру, и слова: сначала сура, потом слова', async ({page}) => {
  await open(page, '/', {learn: {sana: known(3, 0, '2027-01-01'), 112: known(4, 0, '2027-01-01')}})
  await expect(page.getByRole('link', {name: l.dueTitle})).toHaveAttribute('href', '/koran/naizust/112/')
  await expect(page.getByRole('link', {name: w.dueTitle})).toHaveAttribute('href', '/namaz/naizust/sana/')
  expect(await page.locator('.folio-strip').evaluateAll(all => all.map(a => a.getAttribute('href')))).toEqual(['/koran/naizust/112/', '/namaz/naizust/sana/'])
})
test('слова после намаза ведут в дуа, перевод аята подписан', async ({page}) => {
  await open(page, '/namaz/naizust/tahlil/')
  await expect(page.getByRole('link', {name: w.where})).toHaveAttribute('href', '/dua/after/#dua-tahlil')
  await expect(page.getByText('QuranEnc.com')).toHaveCount(0)
  await page.goto('/namaz/naizust/dua/')
  await expect(page.getByText('QuranEnc.com')).toBeVisible()
  await page.getByRole('link', {name: l.close}).click()
  await expect(page).toHaveURL('/namaz/naizust/')
})
test('по-кыргызски: те же слова, свой перевод и надписи', async ({page}) => {
  const k = loadContent('preview', undefined, 'ky'), salawat = spell(k.words!, k.guides, k.duas).find(x => x.id === 'salawat')!
  await open(page, '/ky/namaz/naizust/')
  await expect(page.getByRole('heading', {level: 1, name: ky.words.title})).toBeVisible()
  await page.locator('a[href="/ky/namaz/naizust/salawat/"]').click()
  await title(page, ky.words.read(1, 6))
  await expect(page.locator('.gist')).toHaveText(salawat.parts[0]!.sense)
})
test('в открытой сборке без отметки имама слов намаза нет', async ({page}) => {
  await page.goto('http://localhost:4174/namaz/naizust/')
  await expect(page.getByText(l.soon)).toBeVisible()
  await expect(page.locator('.stance')).toHaveCount(0)
  await page.goto('http://localhost:4174/namaz/')
  await expect(page.getByRole('link', {name: w.title})).toHaveCount(0)
  expect((await page.goto('http://localhost:4174/namaz/naizust/sana/'))!.status()).toBe(404)
})
