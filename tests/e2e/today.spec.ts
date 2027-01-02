import {expect, test, type Page} from '@playwright/test'
import {t as ky} from '../../src/i18n/ky'
import {LOOKS, saved, seed} from './helpers'

/* «Сегодня»: намазы дня, урок и то, что пора повторить. Бишкек, 2 января 2027: фаджр 06:50, восход 08:32, зухр 13:05, аср 15:59, магриб 17:46, иша 19:09. */
test.use({timezoneId: 'Asia/Bishkek'})
const open = async (page: Page, hm: string, p: object = {}, url = '/', day = '2027-01-02') => {
  await page.clock.setFixedTime(new Date(`${day}T${hm}:00+06:00`))
  await page.route('**/api/times-kg?*', r => r.abort())
  await seed(page, {cityId: 20001, ...p})
  await page.goto(url)
  await expect(page.locator('[data-wait=yes]')).toHaveCount(0)
}
const five = (page: Page) => page.getByRole('group', {name: 'Отметить намазы за сегодня'}).getByRole('checkbox')
const box = (page: Page, name: string) => page.getByRole('checkbox', {name: new RegExp(`^${name}`)})

for (const look of LOOKS) test(`окно наступившего намаза загорается по нажатию, будущие ждут: ${look}`, async ({page}) => {
  await open(page, '14:29', {look, xp: 40})
  await expect(five(page)).toHaveCount(5)
  await expect(box(page, 'Аср')).toHaveAccessibleName(/^Аср\s*15:59\s*, следующий$/)
  for (const name of ['Аср', 'Магриб', 'Иша']) await expect(box(page, name)).toBeDisabled()
  await expect(page.getByText('Совершили намаз? Нажмите на его окно. Отметки видите только вы.')).toBeVisible()
  await box(page, 'Фаджр').click()
  await expect(box(page, 'Фаджр')).toBeChecked()
  await expect.poll(() => page.locator('.five :checked+.window .lit').evaluate(e => getComputedStyle(e.querySelector('path')!).strokeDashoffset)).toBe('0px')
  await expect(page.getByText('Совершили намаз?')).toHaveCount(0)
  // за намаз ни опыта, ни дня в серии
  expect(await saved(page)).toMatchObject({prayers: {'2027-01-02': ['fajr']}, xp: 40})
  expect((await saved(page)).days ?? []).toEqual([])
  await page.reload()
  await expect(box(page, 'Фаджр')).toBeChecked()
  await expect(box(page, 'Зухр')).not.toBeChecked()
  await box(page, 'Фаджр').click()
  expect((await saved(page)).prayers).toEqual({})
})
test('ни счёта, ни упрёка за пропущенный намаз', async ({page}) => {
  await open(page, '22:00', {prayers: {'2027-01-01': ['fajr'], '2027-01-02': ['dhuhr']}})
  await expect(five(page)).toHaveCount(5)
  for (const c of await five(page).all()) await expect(c).toBeEnabled()
  await expect(page.getByText('Фаджр через 8 ч 51 мин')).toBeVisible()
  expect(await page.getByRole('main').innerText()).not.toMatch(/пропущ|пропуст|из 5|забыли|не отмеч|каза/i)
})
test('после полуночи начинается новый день: окна снова пустые, ждём фаджр', async ({page}) => {
  await open(page, '00:30', {prayers: {'2027-01-02': ['fajr', 'isha']}}, '/', '2027-01-03')
  await expect(page.getByText('Воскресенье, 3 января')).toBeVisible()
  await expect(page.locator('.five :checked')).toHaveCount(0)
  await expect(box(page, 'Фаджр')).toHaveAccessibleName(/следующий/)
  for (const c of await five(page).all()) await expect(c).toBeDisabled()
})
test.describe('телефон живёт по другим часам', () => {
  test.use({timezoneId: 'Europe/London'})
  test('число на экране то же, что у намазов города', async ({page}) => {
    await open(page, '00:30', {}, '/', '2027-01-03') // в Лондоне ещё 2 января
    await expect(page.getByText('Воскресенье, 3 января')).toBeVisible()
    await expect(page.locator('.five :checked')).toHaveCount(0)
  })
})
test('на экране только то, что осталось: урок и повторение уходят, когда сделаны', async ({page}) => {
  const learn = {112: {n: 4, step: 0, day: '2027-01-01'}, sana: {n: 3, step: 0, day: '2027-01-01'}}, done = {'intro-01': '2027-01-01'}
  await open(page, '14:29', {done, learn})
  await expect(page.getByRole('link', {name: /Пора повторить суру/})).toBeVisible()
  await expect(page.getByRole('link', {name: /Пора повторить слова намаза/})).toBeVisible()
  await expect(page.getByRole('link', {name: /^Вспомнить уроки/})).toHaveAttribute('href', '/povtorenie/')
  await expect(page.getByRole('link', {name: 'Начать урок'})).toHaveAttribute('href', '/urok/intro-02/')
  const set = (p: object) => page.evaluate(p => localStorage.setItem('put.v1', JSON.stringify({...JSON.parse(localStorage.getItem('put.v1')!), ...p})), p)
  // урок пройден, но сура ещё ждёт: день не закончен
  await set({done: {...done, 'intro-02': '2027-01-02'}, reviews: {'2027-01-02': 1}})
  await page.reload()
  await expect(page.getByRole('link', {name: 'Ещё один урок'})).toHaveAttribute('href', '/urok/intro-03/')
  await expect(page.getByRole('link', {name: /^Вспомнить уроки/})).toHaveCount(0)
  await expect(page.getByText('На сегодня достаточно')).toHaveCount(0)
  await set({learn: {112: {n: 4, step: 1, day: '2027-01-02'}, sana: {n: 3, step: 1, day: '2027-01-02'}}})
  await page.reload()
  await expect(page.getByText('На сегодня достаточно. Дальше по желанию.')).toBeVisible()
  await expect(page.getByRole('link', {name: /Пора повторить/})).toHaveCount(0)
  await expect(page.getByRole('link', {name: 'Ещё один урок'})).toHaveClass(/quiet/)
})
for (const [from, name] of [['/', 'Сегодня'], ['/put/', 'Путь']] as const) test(`урок закрывается туда, откуда его открыли: ${name}`, async ({page}) => {
  await open(page, '14:29', {done: {'intro-01': '2027-01-01'}}, from)
  await page.getByRole('main').locator('a[href="/urok/intro-02/"]').click()
  await expect(page).toHaveURL('/urok/intro-02/')
  await page.getByRole('link', {name: 'Закрыть урок'}).click()
  await expect(page).toHaveURL(from)
  await expect(page.getByRole('navigation').getByRole('link', {name})).toHaveAttribute('aria-current', 'page')
})
test('проверка ступени с дороги закрывается на дорогу', async ({page}) => {
  await open(page, '14:29', {done: Object.fromEntries(['01', '02', '03', '04', '05', '06'].map(n => [`intro-${n}`, '2027-01-01']))}, '/put/')
  await page.getByRole('link', {name: 'Проверить себя'}).first().click()
  await expect(page).toHaveURL('/stupen/intro/proverka/')
  await page.getByRole('main').or(page.locator('header')).getByRole('link', {name: /Закрыть/}).first().click()
  await expect(page).toHaveURL('/put/')
})
test('статья дня: весь день одна, завтра другая, на обоих языках та же', async ({page}) => {
  const daily = page.locator('a.daily'), href = async () => (await daily.getAttribute('href'))!.replace(/^\/ky/, '')
  await open(page, '07:00')
  const now = await href()
  await page.clock.setFixedTime(new Date('2027-01-02T23:50:00+06:00')); await page.reload()
  await expect.poll(href).toBe(now)
  await page.goto('/ky/')
  await expect(daily).toContainText(ky.today.article)
  await expect.poll(href).toBe(now)
  await page.goto('/')
  await page.clock.setFixedTime(new Date('2027-01-03T07:00:00+06:00')); await page.reload()
  await expect.poll(href).not.toBe(now)
  await expect(page.locator('[data-wait=yes]')).toHaveCount(0)
  const title = (await daily.locator('b').innerText()).trim()
  await daily.click()
  await expect(page.getByRole('heading', {level: 1})).toHaveText(title)
})
test('город не выбран: окна есть, времени нет, видно, где его выбрать', async ({page}) => {
  await open(page, '14:29', {cityId: null})
  await expect(five(page)).toHaveCount(5)
  await expect(page.locator('.five').getByRole('link', {name: 'Выбрать город'})).toHaveAttribute('href', '/vremya/')
  await box(page, 'Иша').click()
  expect((await saved(page)).prayers).toEqual({'2027-01-02': ['isha']})
})
for (const look of LOOKS) test(`первый экран телефона: все окна и кнопка урока, вся страница короткая: ${look}`, async ({page}) => {
  await page.setViewportSize({width: 390, height: 844})
  await open(page, '14:29', {look, done: {'intro-01': '2027-01-01'}, prayers: {'2027-01-02': ['fajr']}})
  const menu = (await page.getByRole('navigation').boundingBox())!.y, low = async (css: string) => { const b = (await page.locator(css).boundingBox())!; return b.y + b.height }
  expect(await low('.five fieldset')).toBeLessThan(menu)
  expect(await low('.next .btn')).toBeLessThan(menu)
  expect(await page.evaluate(() => document.documentElement.scrollHeight / innerHeight), 'экранов на странице').toBeLessThan(2.5)
})
for (const [url, lang] of [['/', 'ru'], ['/ky/', 'ky']] as const) for (const look of LOOKS) test(`крупный текст и любая ширина: ничего не наезжает и не вылезает: ${lang}, ${look}`, async ({page}) => {
  const wrong: string[] = []
  for (const scale of [1, 1.3]) {
    await page.goto('/net-takoy/')
    await page.evaluate(p => localStorage.setItem('put.v1', JSON.stringify(p)), {v: 1, met: true, cityId: 20001, look, scale, lang, done: {'intro-01': '2027-01-02'}, xp: 1240, days: Array.from({length: 120}, (_, i) => new Date(Date.parse('2027-01-02') - i * 864e5).toISOString().slice(0, 10)).reverse()})
    await open(page, '14:29', {}, url)
    await expect(page.locator('.five .at').last()).toHaveText('19:09')
    for (const width of [340, 360, 390, 700, 900, 1024, 1280]) {
      await page.setViewportSize({width, height: 800})
      wrong.push(...await page.evaluate(where => {
        const ink = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect() }
        const all = [...document.querySelectorAll('.five label')].flatMap(l => [l.querySelector('b')!, l.querySelector('.at')!].map(e => ({l, box: ink(e), text: e.textContent!})))
        const panel = document.querySelector('.five')!.getBoundingClientRect(), card = document.querySelector('.next')!.getBoundingClientRect(), out: string[] = []
        for (const a of all) for (const b of all) if (a.l !== b.l && a.box.left < b.box.left && b.box.left < a.box.right + 1 && a.box.top < b.box.bottom && b.box.top < a.box.bottom) out.push(`${where}: «${a.text}» наезжает на «${b.text}»`)
        for (const a of all) if (a.box.left < panel.left + 2 || a.box.right > panel.right - 2) out.push(`${where}: «${a.text}» вылезает`)
        for (const e of document.querySelectorAll('.next .aim b,.next .aim span')) if (ink(e).right > card.right - 8) out.push(`${where}: цель дня вылезает из карточки`)
        for (const css of ['.hello .date', '.hello .stats', '.hello .big', '.hello .greeting', '.five']) for (const e of document.querySelectorAll(css)) {
          const b = css === '.five' ? panel : e.matches('.stats') ? e.getBoundingClientRect() : ink(e)
          if (!b.width) continue
          if (card.left < b.right && b.left < card.right && card.top < b.bottom && b.top < card.bottom) out.push(`${where}: ${css} под карточкой урока`)
          if (css !== '.five' && panel.left < b.right && b.left < panel.right && panel.top < b.bottom && b.top < panel.bottom) out.push(`${where}: ${css} под окнами`)
          if (b.right > innerWidth) out.push(`${where}: ${css} за краем`)
        }
        if (document.documentElement.scrollWidth > innerWidth) out.push(`${where}: страница едет вбок`)
        return out
      }, `${width}/${scale}`))
    }
  }
  expect(wrong).toEqual([])
})
test('открытый сайт без отметок имама: намазы на месте, уроки и статья честно ждут', async ({page}) => {
  await open(page, '14:29', {}, 'http://localhost:4174/')
  await expect(five(page)).toHaveCount(5)
  await expect(page.getByRole('heading', {name: 'Уроки готовятся'})).toBeVisible()
  await expect(page.locator('a.daily')).toHaveCount(0)
  await page.getByRole('navigation').getByRole('link', {name: 'Путь'}).click()
  await expect(page.getByText('Каждый урок сначала проверяет имам.')).toBeVisible()
})
