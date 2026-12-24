import {expect, test, type Page} from '@playwright/test'
import {loadContent} from '../../src/content/load'
import {HOURS} from '../../src/dua/look'
import {shelf, shelves} from '../../src/dua/shelves'
import {t} from '../../src/i18n/ru'
import {mushaf} from '../../src/quran/mushaf'
import {saved, seed} from './helpers'

// часы телефона и города совпадают: утро здесь и утро там
test.use({timezoneId: 'Asia/Almaty'})
const {duas, guides} = loadContent('preview'), on = shelves(duas)
const main = (page: Page) => page.getByTestId('main')
async function open(page: Page, path: string, p: object = {}, at = '2026-12-24T09:00') {
  await page.clock.setFixedTime(new Date(`${at}:00+05:00`))
  await page.route('https://api.muftyat.kz/**', r => r.abort())
  await seed(page, {cityId: 72, ...p})
  await page.goto(path)
}

test('полки: окна с часами дня и камни на случай, утром отмечено утро', async ({page}) => {
  await open(page, '/dua/')
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Дуа и зикр')
  const hours = page.getByRole('region', {name: 'Каждый день'}), cases = page.getByRole('region', {name: 'На случай'})
  await expect(hours.getByRole('link')).toHaveCount(HOURS.length)
  await expect(cases.getByRole('link')).toHaveCount(on.length - HOURS.length)
  await expect(hours.getByRole('link', {name: 'Утро'})).toContainText('Сейчас')
  await expect(page.getByText('Сейчас', {exact: true})).toHaveCount(1)
  for (const {group} of on) await expect(page.locator(`main a[href="/dua/${group}/"]`)).toHaveCount(1)
  await cases.getByRole('link', {name: 'Дом и дорога'}).click()
  await expect(page).toHaveURL('/dua/home/')
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Дом и дорога')
})
test('поиск понимает простые слова, живёт в адресе и открывает нужное дуа', async ({page}) => {
  await open(page, '/dua/')
  const find = page.getByRole('searchbox', {name: 'Какие слова вам нужны?'}), first = page.locator('.answers a').first()
  for (const [q, id] of [['дождь', 'dua-dozhd'], ['долг', 'dua-dolg'], ['болит', 'dua-bol'], ['поел', 'dua-eda-posle']] as const) {
    await find.fill(q)
    await expect(first, q).toHaveAttribute('href', new RegExp(`#${id}$`))
  }
  await expect(page).toHaveURL(/\?q=/)
  await page.reload()
  await expect(find).toHaveValue('поел')
  await find.fill('телевизор')
  await expect(page.getByText('Ничего не нашлось. Попробуйте другое слово.')).toBeVisible()
  await find.fill('дождь')
  await first.click()
  await expect(page.getByRole('heading', {level: 2, name: 'Пошёл дождь'})).toBeVisible()
  await page.getByRole('link', {name: 'Вернуться к полкам'}).click()
  await expect(page).toHaveURL(/\/dua\/$/)
})
for (const {group} of on) test(`полка «${t.dua.groups[group]}»: у каждого дуа слова, чтение, перевод, повод и источник`, async ({page}) => {
  await open(page, `/dua/${group}/`)
  const all = shelf(duas, group), step = page.getByTestId('step')
  for (const [i, d] of all.entries()) {
    await expect(step.getByRole('heading', {level: 2})).toHaveText(d.title)
    const inside = async (text: string) => expect(((await step.innerText()).replace(/\s+/g, ' '))).toContain(text.replace(/\s+/g, ' '))
    await inside(d.when)
    for (const text of [mushaf(d.arabic), d.translit, d.translation, d.note ?? '']) for (const line of text.split('\n')) await inside(line)
    if (d.repeat) await expect(step.getByText(t.dua.times(d.repeat), {exact: true})).toBeVisible()
    expect(await page.getByRole('list', {name: 'Источники'}).getByRole('listitem').count()).toBeGreaterThan(0)
    if (i === all.length - 1) break
    if (d.repeat) await page.getByRole('button', {name: 'Дальше без счёта'}).click(); else await main(page).click()
  }
})
test('счёт: каждое касание одна бусина, последнее касание не проскакивает дальше', async ({page}) => {
  // часы здесь идут: после последней бусины кнопка ненадолго замирает
  await seed(page, {})
  await page.goto('/dua/after/')
  await expect(main(page)).toHaveText('Считать до 3')
  await main(page).click()
  await expect(main(page)).toHaveText('1 из 3')
  await page.getByTestId('beads').click()
  await expect(main(page)).toHaveText('2 из 3')
  await main(page).click()
  await expect(main(page)).toHaveText('Дальше')
  await main(page).click()
  await expect(page.getByRole('heading', {level: 2})).toHaveText('Астагфируллах')
  await page.waitForTimeout(800)
  await main(page).click()
  await expect(page.getByRole('heading', {level: 2})).toHaveText('Ты Источник мира')
  await expect(page.getByRole('heading', {level: 2})).toBeFocused()
})
test('клавиатура, ссылка на одно дуа и конец полки; очков и записей нет', async ({page}) => {
  await open(page, '/dua/food/#dua-eda-posle')
  const title = page.getByRole('heading', {level: 2}), before = await saved(page)
  await expect(title).toHaveText('После еды')
  await page.keyboard.press('ArrowLeft')
  await expect(title).toHaveText('Забыли сказать в начале')
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight')
  await expect(title).toHaveText('За тех, кто вас накормил')
  await expect(main(page)).toHaveText('Готово')
  await main(page).click()
  await expect(page).toHaveURL('/dua/')
  expect(await saved(page)).toEqual(before)
})
test('чётки: круги по 33, выбор слов, счёт нигде не остаётся', async ({page}) => {
  await open(page, '/dua/')
  await page.getByRole('link', {name: 'Открыть чётки'}).click()
  await expect(page).toHaveURL('/dua/chetki/')
  const before = await saved(page)
  await expect(page.getByRole('button', {name: 'Сначала'})).toBeDisabled()
  await expect(main(page)).toHaveText('Считать')
  for (let i = 0; i < 33; i++) await main(page).click()
  await expect(main(page)).toHaveText('33')
  await expect(page.getByText('Круг 1', {exact: true})).toBeVisible()
  await page.getByTestId('beads').click()
  await expect(main(page)).toHaveText('1')
  await expect(page.getByText('Круг 2', {exact: true})).toBeVisible()
  const words = page.getByRole('group', {name: 'Какие слова говорить'}).getByRole('radio')
  await expect(words).toHaveCount(shelf(duas, 'zikr').length)
  await words.nth(2).check({force: true})
  await expect(page.getByRole('heading', {level: 2})).toHaveText(shelf(duas, 'zikr')[2]!.title)
  await expect(main(page)).toHaveText('Считать')
  expect(await saved(page)).toEqual(before)
})
test('двери: с главной по часу дня, со страницы намаза и с последнего шага намаза', async ({page}) => {
  await open(page, '/')
  await page.getByRole('link', {name: /^Слова на утро/}).click()
  await expect(page).toHaveURL('/dua/morning/')
  await page.goto('/namaz/')
  await page.getByRole('link', {name: /^Дуа и зикр/}).click()
  await expect(page).toHaveURL('/dua/')
  const steps = guides.find(g => g.id === 'fajr')!.steps
  await page.goto(`/namaz/fajr/#${steps.at(-1)!.id}`)
  await page.getByRole('link', {name: 'Слова после намаза'}).click()
  await expect(page).toHaveURL('/dua/after/')
})
test('ночью главная предлагает слова перед сном', async ({page}) => {
  await open(page, '/', {}, '2026-12-24T23:00')
  await expect(page.getByRole('link', {name: /^Слова перед сном/})).toHaveAttribute('href', '/dua/sleep/')
})
test('из Корана возвращаются к тому же дуа', async ({page}) => {
  await open(page, '/dua/ask/#dua-musa')
  await page.getByRole('list', {name: 'Источники'}).getByRole('link', {name: /^Коран/}).click()
  await expect(page).toHaveURL(/\/koran\/sura\//)
  await page.getByRole('link', {name: /^(Закрыть|Вернуться)/}).first().click()
  await expect(page).toHaveURL('/dua/ask/#dua-musa')
  await expect(page.getByRole('heading', {level: 2})).toHaveText('Перед трудным разговором')
})
test('открытый сайт без проверенных слов говорит об этом и никуда не зовёт', async ({page}) => {
  test.skip(shelves(loadContent('public').duas).length > 0, 'часть слов проверена')
  const base = 'http://localhost:4174'
  await open(page, `${base}/dua/`)
  await expect(page.getByText('Слова появятся здесь, когда их проверит имам.')).toBeVisible()
  await expect(page.getByRole('link', {name: 'Открыть чётки'})).toHaveCount(0)
  await page.goto(`${base}/dua/morning/`)
  await expect(page.getByRole('heading', {name: 'Такой страницы нет'})).toBeVisible()
  for (const path of ['/', '/namaz/']) {
    await page.goto(base + path)
    await expect(page.locator('a[href^="/dua/"]')).toHaveCount(0)
  }
})
