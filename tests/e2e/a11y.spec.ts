import AxeBuilder from '@axe-core/playwright'
import {expect, test, type Page} from '@playwright/test'
import {LOOKS, OFFER, seed} from './helpers'

test.use({timezoneId: 'Asia/Bishkek'})

const next = (page: Page) => page.getByRole('button', {name: 'Дальше'}).click()
/** Дальше город не выбран: его ещё спросят. */
const NO_CITY = {cityId: null}
const LEARNT = {1: {n: 7, step: 0, day: '2026-12-20'}, 112: {n: 2, step: 0, day: '2026-12-21'}}
const WORDS = {takbir: {n: 1, step: 0, day: '2026-12-20'}, sana: {n: 2, step: 0, day: '2026-12-21'}, qunut: {n: 10, step: 0, day: '2026-12-20'}}
const SCREENS: [string, string, ((page: Page) => Promise<unknown>)?, object?][] = [
  ['главная', '/'], ['путь', '/put/'], ['путь, раскрыты все ступени', '/put/', async p => { await p.locator('.world[data-open]').waitFor(); for (const b of await p.locator('.world:not([data-open]) h2 button').all().then(all => all.reverse())) await b.click(); await p.waitForTimeout(900) }],
  ['путь, ступень ждёт проверки', '/put/', undefined, {done: Object.fromEntries(['01', '02', '03', '04', '05', '06'].map(n => [`intro-${n}`, '2026-12-20']))}], ['первый запуск', '/start/'], ['намазы', '/namaz/'], ['намаз по шагам', '/namaz/fajr/'], ['длинный шаг', '/namaz/fajr/#r1-fatiha'],
  ['время', '/vremya/', p => p.getByText('Поправить минуты').click()], ['профиль', '/profil/'], ['урок', '/urok/purity-02/'],
  ['вопрос', '/urok/purity-02/', async p => { while (!(await p.getByRole('group').or(p.locator('.options')).first().isVisible())) await next(p) }],
  ['выбор города', '/vremya/', async p => { await p.getByRole('button', {name: 'Сменить город'}).click(); await p.getByRole('searchbox').fill('абай'); await p.getByRole('listitem').first().waitFor() }],
  ['выбор города, своё место', '/vremya/', async p => { await p.getByRole('button', {name: 'Сменить город'}).click(); await p.getByText('Добавить своё место').click(); await p.getByRole('button', {name: 'Все столицы'}).click(); await p.getByLabel('Числа с карты').fill('42.95, 74.72'); await p.getByLabel('Какое здесь время').waitFor() }],
  ['список сур', '/koran/'], ['поиск суры', '/koran/', async p => { await p.getByRole('searchbox').fill('ан'); await p.getByText(/^Нашлось/).waitFor() }],
  ['чтение суры', '/koran/sura/?s=80&a=29', async p => { await p.getByRole('article', {name: 'Аяты 28–30'}).waitFor(); await p.getByText('Как читать перевод').click() }],
  ['заучивание, список', '/koran/naizust/', undefined, {learn: LEARNT}], ['заучивание, чтение', '/koran/naizust/108/'],
  ['заучивание, закрытые слова', '/koran/naizust/110/', async p => { for (let i = 0; i < 3; i++) await p.getByTestId('main').click(); await p.locator('button.veil').first().click() }],
  ['заучивание, повторение', '/koran/naizust/1/', async p => { for (let i = 0; i < 2; i++) await p.getByTestId('main').click(); await p.locator('.slip').first().click() }, {learn: LEARNT}],
  ['заучивание, аят выучен', '/koran/naizust/112/', async p => { for (let i = 0; i < 11; i++) await p.getByTestId('main').click(); await p.getByRole('heading', {name: 'Аят 3 выучен'}).waitFor() }, {learn: LEARNT}],
  ['главная, пора повторить суру', '/', p => p.getByText('Пора повторить суру').waitFor(), {learn: LEARNT}],
  ['слова намаза, список', '/namaz/naizust/', undefined, {learn: WORDS}], ['слова намаза, закрытые слова', '/namaz/naizust/tashahhud/', async p => { for (let i = 0; i < 3; i++) await p.getByTestId('main').click(); await p.locator('button.veil').first().click() }],
  ['слова намаза, повторение', '/namaz/naizust/qunut/', async p => { for (let i = 0; i < 2; i++) await p.getByTestId('main').click(); await p.locator('.slip').first().click() }, {learn: WORDS}],
  ['слова после намаза', '/namaz/naizust/tahlil/'], ['главная, пора повторить слова', '/', p => p.getByText('Пора повторить слова намаза').waitFor(), {learn: {takbir: WORDS.takbir}}],
  ['энциклопедия', '/enciklopediya/'], ['поиск статьи', '/enciklopediya/', async p => { await p.getByRole('searchbox').fill('намаз'); await p.getByText(/^Нашлось/).waitFor() }],
  ['статья с мнениями', '/enciklopediya/omovenie/'], ['статья с позами', '/enciklopediya/rakaat/'],
  ['ответ листом внизу', '/povtorenie/', async p => { await p.locator('.opt').first().click(); await p.locator('.tell[data-mark]').waitFor() }],
  ['новый аккаунт', '/akkaunt/', p => p.getByRole('button', {name: 'Создать аккаунт'}).click()], ['вход', '/akkaunt/#voyti'],
  ['рамадан', '/ramadan/', async p => { await p.getByText('Забыл о посте и поел').click(); await p.getByRole('button', {name: '5 марта', exact: true}).click() }],
  ['рамадан, поиск', '/ramadan/', async p => { await p.getByRole('searchbox').fill('капли'); await p.getByText('Капли в глаза').click() }],
  ['дуа', '/dua/'], ['дуа, поиск', '/dua/', async p => { await p.getByRole('searchbox').fill('дом'); await p.getByText(/^Нашлось/).waitFor() }],
  ['дуа по одному', '/dua/hard/'], ['дуа со счётом', '/dua/after/', async p => { await p.getByTestId('main').click(); await p.getByText('1 из 3').first().waitFor() }], ['чётки', '/dua/chetki/', p => p.getByTestId('main').click()],
  ['кибла', '/kibla/', p => p.getByText('Стою чуть в стороне от киблы').click()],
  ['кибла, круг повёрнут рукой', '/kibla/', async p => { await p.getByRole('button', {name: 'Повернуть круг вправо'}).click(); await p.getByRole('button', {name: 'Вернуть север наверх'}).waitFor() }],
  ['кибла с компасом', '/kibla/', async p => { await p.locator('.dial').waitFor(); await p.evaluate(() => dispatchEvent(Object.assign(new Event('deviceorientationabsolute'), {alpha: 30, beta: 3, gamma: 2, absolute: true}))); await p.getByText(/^Повернитесь/).first().waitFor() }],
  ['закят', '/zakyat/'],
  ['установка, iPhone', '/ustanovka/', async p => { await p.getByRole('radio', {name: 'iPhone'}).check(); await p.getByText('Как убрать приложение').click() }],
  ['установка, Android', '/ustanovka/', async p => { await p.evaluate(OFFER); await p.getByRole('radio', {name: 'Android'}).check(); await expect(p.getByRole('button', {name: 'Установить'})).toBeVisible() }],
  ['установка, компьютер', '/ustanovka/'],
  ['вблизи', '/vblizi/', p => p.locator('.stage[data-state=live]').waitFor()], ['движения намаза', '/namaz/pozy/', p => p.locator('.figure[data-state=live]').first().waitFor()], ['вблизи, луна', '/vblizi/#moon', p => p.locator('.stage[data-state=live]').waitFor()], ['статья с моделью', '/enciklopediya/hadzh/', p => p.locator('.stage[data-state=live]').waitFor()],
  ['закят с итогом', '/zakyat/', async p => {
    await p.getByLabel('Деньги', {exact: true}).fill('4200000'); await p.getByLabel('Золото, граммов').fill('20'); await p.getByRole('button', {name: 'Добавить другую пробу'}).first().click()
    await p.getByText(/^Цена грамма/).click(); await p.getByLabel('Когда у вас набрался нисаб?').fill('2025-06-10'); await p.getByRole('radio', {name: 'Лошади'}).check(); await p.locator('.zak-asks summary').first().click()
  }],
  ['закят, нисаба нет', '/zakyat/', async p => { await p.getByLabel('Деньги', {exact: true}).fill('900000'); await p.getByLabel('Сколько голов').fill('45') }],
  ['не найдено', '/net-takoy/'],
  ['первый вопрос: город', '/start/', async p => { await p.locator('.guess').waitFor(); await p.getByText('Другие города и страны').click(); await p.getByText('Добавить своё место').click() }, NO_CITY],
  ['второй вопрос, город выбран', '/start/', async p => { await p.getByRole('button', {name: 'Бишкек', exact: true}).click(); await p.locator('.picked').waitFor() }, NO_CITY],
  ['главная спрашивает город', '/', p => p.locator('section.city-ask').waitFor(), NO_CITY], ['главная, город выбран', '/', p => p.locator('.city-ask .btn').click(), NO_CITY],
]
for (const look of LOOKS) for (const [name, url, act, more] of SCREENS)
  test(`доступность: ${name}, ${look}`, async ({page}) => {
    await page.setViewportSize({width: 360, height: 780})
    await page.clock.setFixedTime(new Date('2026-12-21T08:29:00Z'))
    await page.route('https://api.muftyat.kz/**', r => r.abort())
    await seed(page, {look, cityId: 72, xp: 20, done: {'intro-01': '2026-12-20'}, days: ['2026-12-21'], prayers: {'2026-12-21': ['fajr']}, reading: '2:255', marks: ['2:255', '80:28'], ...more})
    await page.goto(url)
    await act?.(page)
    // пока страница не вспомнила прогресс, место под него пустое: смотрим на готовую
    await expect(page.locator('[data-wait=yes]')).toHaveCount(0)
    // вспомненное проявляется за долю секунды: посреди проявления цвет текста ещё бледный, и контраст мерился бы не тот, что видит человек
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter(a => a instanceof CSSTransition && a.transitionProperty === 'opacity' && a.playState === 'running').length)).toBe(0)
    const {violations} = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()
    expect(violations.map(v => `${v.impact} ${v.id}: ${v.nodes.map(n => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).slice(0, 3).join(' | ')}`)).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  })
test('намаз проходится с клавиатуры', async ({page}) => {
  await seed(page, {})
  await page.goto('/namaz/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', {name: 'К содержанию'})).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', {name: /Фаджр/})).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', {name: 'Начальный такбир'})).toBeVisible()
  await page.waitForFunction(() => document.documentElement.dataset.leaving === undefined && !document.getAnimations().some(a => /^come-|^rise-in/.test(a.id))) // экран доехал, можно листать
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('heading', {name: 'Стояние: восхваление'})).toBeFocused()
})
