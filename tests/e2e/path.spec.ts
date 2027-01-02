import {expect, test} from '@playwright/test'
import {loadContent} from '../../src/content/load'
import {saved, seed} from './helpers'

const lessons = loadContent('preview').lessons.map(l => l.id)

const day = (back: number) => { const d = new Date(Date.now() - back * 864e5); return d.toISOString().slice(0, 10) }

test('первый запуск: ответы запоминаются, потом открывается путь', async ({page}) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/start\/$/)
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Где вы живёте?')
  await page.getByRole('button', {name: 'Пропустить'}).click()
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Что вам ближе?')
  await page.getByRole('button', {name: 'Хочу укрепить основы'}).click()
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Какой вид вам нравится?')
  await page.getByRole('button', {name: /Спокойный/}).click()
  await expect(page.locator('html')).toHaveAttribute('data-look', 'calm')
  await expect(page).toHaveURL('/')
  expect(await saved(page)).toMatchObject({start: 'refresh', look: 'calm', met: true})
  await page.reload()
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(page).toHaveURL('/')
})
test('все вопросы первого запуска можно пропустить', async ({page}) => {
  await page.goto('/start/')
  for (const title of ['Где вы живёте?', 'Что вам ближе?', 'Какой вид вам нравится?']) {
    await expect(page.getByRole('heading', {level: 1})).toHaveText(title)
    await page.getByRole('button', {name: 'Пропустить'}).click()
  }
  await expect(page).toHaveURL('/')
  expect(await saved(page)).toMatchObject({start: null, look: 'playful', met: true})
})
test('лёгкий вид: барс, серия и опыт на виду', async ({page}) => {
  await seed(page, {xp: 40, days: [day(1), day(0)], done: {}})
  await page.goto('/')
  await expect(page.getByRole('img', {name: /барса/})).toBeVisible()
  await expect(page.getByRole('link', {name: /2 дня подряд.*40 опыта/})).toBeVisible()
})
test('спокойный вид: ни барса, ни серии, ни опыта', async ({page}) => {
  await seed(page, {look: 'calm', xp: 40, days: [day(1), day(0)]})
  await page.goto('/')
  await expect(page.getByRole('link', {name: /Начать урок/})).toBeVisible()
  await expect(page.getByRole('img', {name: /барса/})).toBeHidden()
  await expect(page.getByRole('link', {name: /дня подряд|опыта/})).toHaveCount(0)
  await expect(page.getByRole('progressbar')).toHaveCount(0)
})
test('уроки всех пяти ступеней открыты сразу, пустого «Скоро» нет: свёрнутая ступень раскрывается касанием', async ({page}) => {
  await seed(page, {})
  await page.goto('/put/')
  await expect(page.getByText('Скоро')).toHaveCount(0)
  await expect(page.getByRole('heading', {name: 'Остальные ступени'})).toHaveCount(0)
  for (const [name, bed] of [['Знакомство', 'path'], ['Вера', 'rocks'], ['Чистота', 'river'], ['Намаз', 'carpet'], ['Жизнь мусульманина', 'street']]) {
    const stage = page.getByRole('region', {name, exact: true})
    if (name !== 'Знакомство') await stage.getByRole('button').click()
    await expect(stage.locator(`[data-bed=${bed}]`), `у ступени «${name}» своя дорога`).toBeVisible()
    await expect(stage.locator('.goal a')).toBeVisible()
  }
  await page.getByRole('region', {name: 'Чистота'}).getByRole('link', {name: /Четыре обязательных действия омовения/}).click()
  await expect(page).toHaveURL('/urok/purity-02/')
})
test('новичок начинает со «Знакомства», а кто укрепляет основы, с намаза', async ({page}) => {
  await seed(page, {start: 'new'})
  await page.goto('/')
  await expect(page.getByRole('link', {name: /Начать урок/})).toHaveAttribute('href', '/urok/intro-01/')
  await page.evaluate(() => localStorage.setItem('put.v1', JSON.stringify({met: true, start: 'refresh'})))
  await page.reload()
  await expect(page.getByRole('link', {name: /Начать урок/})).toHaveAttribute('href', '/urok/prayer-01/')
})
test('пока человек идёт по уроку, над пейзажем проходит день', async ({page}) => {
  await seed(page, {})
  await page.goto('/urok/faith-01/')
  const seen: (string | null)[] = []
  for (let i = 0; i < 7; i++) {
    const sky = page.locator('.view [data-sky]')
    await expect(page.getByRole('heading', {level: 2})).toBeVisible()
    if (await sky.count()) seen.push(await sky.getAttribute('data-sky'))
    await page.getByRole('button', {name: 'Дальше'}).click()
  }
  expect(new Set(seen).size).toBeGreaterThan(2)
})
test('начатый урок предлагается продолжить, пройденный отмечен', async ({page}) => {
  await seed(page, {at: {'purity-02': 2}})
  await page.goto('/')
  await expect(page.getByRole('link', {name: /Продолжить урок/})).toHaveAttribute('href', '/urok/purity-02/')
  await page.evaluate(done => localStorage.setItem('put.v1', JSON.stringify({met: true, done})), Object.fromEntries(lessons.map(id => [id, '2026-12-22'])))
  await page.reload()
  await expect(page.getByText('Все готовые уроки пройдены')).toBeVisible()
  await page.goto('/put/')
  await page.getByRole('region', {name: 'Чистота'}).getByRole('button').click()
  await expect(page.getByRole('region', {name: 'Чистота'}).getByRole('link', {name: /Четыре/})).toContainText('пройден')
})
