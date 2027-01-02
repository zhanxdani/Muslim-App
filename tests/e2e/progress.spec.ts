import {expect, test, type Page} from '@playwright/test'
import {loadContent} from '../../src/content/load'
import {LOOKS, saved, seed} from './helpers'

const NOW = new Date('2026-12-24T10:00:00Z') // четверг
const {lessons} = loadContent('preview'), byId = new Map(lessons.map(l => [l.id, l]))
const next = (page: Page) => page.getByRole('button', {name: 'Дальше', exact: true})
test.beforeEach(({page}) => page.clock.setFixedTime(NOW))

/** Отвечает на вопросы, пока они есть. wrong: на какие по счёту вопросы ответить неверно. */
async function answerAll(page: Page, wrong: number[] = []) {
  const all = lessons.flatMap(l => l.questions)
  for (let i = 0; ; i++) {
    // страница собрана заранее с первой карточки: ждём, пока откроется вопрос или итоги
    await expect(page.locator('.ask, .finish')).toBeVisible()
    if (!(await page.locator('.ask').count())) return i
    const prompt = await page.locator('.ask h2').innerText(), q = all.find(q => q.prompt === prompt)!
    const pick = wrong.includes(i) ? (q.answer + 1) % q.options.length : q.answer
    await page.getByRole('button', {name: q.options[pick]!, exact: true}).click()
    await expect(page.getByRole('status')).toContainText(wrong.includes(i) ? 'Не совсем' : 'Верно')
    await next(page).click()
    await expect(page.getByRole('heading', {name: prompt, exact: true})).toHaveCount(0)
  }
}
test('на главной видны серия, опыт, уровень и цель дня, всё ведёт в профиль', async ({page}) => {
  await seed(page, {xp: 80, days: ['2026-12-23', '2026-12-24'], done: {'intro-01': '2026-12-24'}, goal: 20})
  await page.goto('/')
  const stats = page.getByRole('main').getByRole('link', {name: /2 дня подряд.*80 опыта.*Уровень 3/})
  await expect(stats).toBeVisible()
  await expect(page.getByRole('progressbar', {name: 'Цель на сегодня: 10 из 20 опыта'})).toBeVisible()
  await stats.click()
  await expect(page).toHaveURL('/profil/')
})
test('на дороге следующий урок зовёт сам, у начатого видно, сколько пройдено', async ({page}) => {
  await seed(page, {done: {'intro-01': '2026-12-24'}, at: {'intro-02': 3}})
  await page.goto('/put/')
  const stop = page.locator('[data-state=next]')
  await expect(stop).toHaveCount(1)
  await expect(stop).toHaveAttribute('href', '/urok/intro-02/')
  await expect(stop.locator('.tag')).toHaveText('Продолжить')
  const cards = byId.get('intro-02')!.cards.length + byId.get('intro-02')!.questions.length
  expect(await stop.locator('.dot').evaluate(e => parseFloat(e.style.getPropertyValue('--part')))).toBeCloseTo((3 / cards) * 100, 0)
})
for (const look of LOOKS) test(`ответ появляется листом внизу экрана, кнопка всегда под пальцем: ${look}`, async ({page}) => {
  const l = byId.get('intro-01')!
  await seed(page, {look, at: {'intro-01': l.cards.length}})
  await page.goto('/urok/intro-01/')
  const q = l.questions[0]!
  await page.getByRole('button', {name: q.options[q.answer]!, exact: true}).click()
  const sheet = page.locator('.tell')
  await expect(sheet).toHaveAttribute('data-mark', 'ok')
  await expect(sheet).toContainText(q.explain)
  await expect.poll(() => sheet.evaluate(e => Math.round(innerHeight - e.getBoundingClientRect().bottom))).toBe(0)
  await expect(next(page)).toBeInViewport()
})
test('три верных подряд отмечены, ошибка ничего не отнимает и запоминается для повторения', async ({page}) => {
  const l = byId.get('intro-01')!
  await seed(page, {at: {'intro-01': l.cards.length}, xp: 20})
  await page.goto('/urok/intro-01/')
  for (const [i, q] of l.questions.entries()) {
    const pick = i === 0 ? (q.answer + 1) % q.options.length : q.answer
    await page.getByRole('button', {name: q.options[pick]!, exact: true}).click()
    if (i === 3) await expect(page.locator('.tell')).toContainText('3 подряд')
    else await expect(page.locator('.tell')).not.toContainText('подряд')
    await next(page).click()
  }
  await answerAll(page)
  await expect(page.getByRole('heading', {name: 'Урок пройден'})).toBeVisible()
  expect(await saved(page)).toMatchObject({xp: 30, weak: ['intro-01/q1']})
})
test('итоги урока: опыт, новый уровень, неделя и первая награда', async ({page}) => {
  const l = byId.get('intro-01')!
  await seed(page, {at: {'intro-01': l.cards.length}, xp: 20, days: ['2026-12-23']})
  await page.goto('/urok/intro-01/')
  await answerAll(page)
  await expect(page.getByText('+10 опыта')).toBeVisible()
  await expect(page.getByText('Новый уровень: 2')).toBeVisible()
  await expect(page.getByRole('progressbar', {name: 'Уровень 2: 30 из 70 опыта'})).toBeVisible()
  await expect(page.getByRole('progressbar', {name: 'Цель на сегодня: 10 из 10 опыта'})).toBeVisible()
  const week = page.getByRole('list', {name: '2 дня подряд'})
  await expect(week.getByRole('listitem')).toHaveCount(7)
  await expect(week.getByRole('listitem').filter({hasText: 'был урок'})).toHaveCount(2)
  await expect(page.getByRole('heading', {name: 'Новая награда'})).toBeVisible()
  await expect(page.locator('.fresh').getByRole('listitem')).toHaveText('Первый урок: есть')
  await expect(page.getByRole('link', {name: 'Готово'})).toBeInViewport()
  await expect(page.getByRole('link', {name: 'Создать аккаунт'})).toBeAttached() // приглашение только после первого урока
})
test('урок повторно: ни опыта, ни награды второй раз', async ({page}) => {
  const l = byId.get('intro-01')!
  await seed(page, {at: {'intro-01': l.cards.length}, xp: 10, done: {'intro-01': '2026-12-20'}, days: ['2026-12-20']})
  await page.goto('/urok/intro-01/')
  await answerAll(page)
  await expect(page.getByRole('heading', {name: 'Урок пройден'})).toBeVisible()
  await expect(page.getByText(/\+\d+ опыта/)).toHaveCount(0)
  await expect(page.getByRole('heading', {name: 'Новая награда'})).toHaveCount(0)
})
test('повторение: пять вопросов, трудный первым, опыт не больше трёх раз в день', async ({page}) => {
  const l = byId.get('intro-01')!, hard = l.questions[2]!
  await page.emulateMedia({reducedMotion: 'reduce'}) // двадцать вопросов подряд: листы не ждём
  await seed(page, {done: {'intro-01': '2026-12-20', 'intro-02': '2026-12-21'}, xp: 20, weak: [`intro-01/${hard.id}`]})
  await page.goto('/')
  await page.getByRole('link', {name: /^Вспомнить уроки.*где была ошибка/}).click()
  await expect(page).toHaveURL('/povtorenie/')
  await expect(page.getByRole('heading', {level: 2, name: hard.prompt, exact: true})).toBeVisible()
  await answerAll(page, [1])
  await expect(page.getByRole('heading', {name: 'Повторение закончено'})).toBeVisible()
  await expect(page.getByText('Верных ответов: 4 из 5.')).toBeVisible()
  await expect(page.getByText('+10 опыта')).toBeVisible()
  const p = await saved(page)
  expect(p).toMatchObject({xp: 30, reviews: {'2026-12-24': 1}, days: ['2026-12-24']})
  expect(p.weak).toHaveLength(1)
  expect(p.weak).not.toContain(`intro-01/${hard.id}`)
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', {name: 'Повторить ещё'}).click()
    await expect(page.getByRole('heading', {name: 'Повторение закончено'})).toHaveCount(0)
    await answerAll(page)
    await expect(page.getByRole('heading', {name: 'Повторение закончено'})).toBeVisible()
  }
  expect(await saved(page)).toMatchObject({xp: 50, reviews: {'2026-12-24': 4}})
  await expect(page.getByText(/Опыт за повторение даётся три раза в день/)).toBeVisible()
})
test('повторять пока нечего: ссылки на главной нет, а страница объясняет', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  await expect(page.getByRole('link', {name: 'Начать урок'})).toBeVisible()
  await expect(page.locator('a[href="/povtorenie/"]')).toHaveCount(0)
  await page.goto('/povtorenie/')
  await expect(page.getByRole('heading', {name: 'Пока повторять нечего'})).toBeVisible()
})
for (const look of LOOKS) test(`профиль: уровень, неделя, цель дня и награды: ${look}`, async ({page}) => {
  await seed(page, {look, xp: 130, done: Object.fromEntries(lessons.slice(0, 10).map(l => [l.id, '2026-12-20'])), tests: {intro: '2026-12-20'}, days: ['2026-12-21', '2026-12-22', '2026-12-24']})
  await page.goto('/profil/')
  await expect(page.getByRole('progressbar', {name: 'Уровень 4: 130 из 180 опыта'})).toBeVisible()
  await expect(page.getByRole('list', {name: '3 дня подряд'}).getByRole('listitem').filter({hasText: 'был урок'})).toHaveCount(3)
  await page.getByRole('radio', {name: '30 опыта'}).check()
  expect(await saved(page)).toMatchObject({goal: 30})
  const awards = page.getByRole('region', {name: 'Награды'})
  await expect(awards.getByRole('listitem')).toHaveCount(11)
  await expect(awards.getByRole('listitem').filter({hasText: 'есть'})).toHaveCount(3)
  await expect(awards).toContainText('3 из 11')
})
test('азарта нет: ни монет, ни жизней, ни сундуков, ни рейтингов', async ({page}) => {
  await seed(page, {xp: 130, done: {'intro-01': '2026-12-20'}, days: ['2026-12-20']})
  for (const url of ['/', '/put/', '/profil/', '/povtorenie/']) {
    await page.goto(url)
    await expect(page.getByRole('main')).toBeVisible()
    expect(await page.getByRole('main').innerText()).not.toMatch(/монет|кристалл|алмаз|жизней|сердечк|сундук|лига|рейтинг|ставк|купить/i)
  }
})
