import {expect, test} from '@playwright/test'
import {loadContent} from '../../src/content/load'
import {saved, seed} from './helpers'

const lessons = loadContent('preview').lessons.map(l => l.id)

const day = (back: number) => { const d = new Date(Date.now() - back * 864e5); return d.toISOString().slice(0, 10) }

test('первый запуск: ответы запоминаются, потом открывается путь', async ({page}) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/start\/$/)
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Что вам ближе?')
  await page.getByRole('button', {name: 'Хочу укрепить основы'}).click()
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Какой вид вам нравится?')
  await page.getByRole('button', {name: /Спокойный/}).click()
  await expect(page.locator('html')).toHaveAttribute('data-look', 'calm')
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Где вы живёте?')
  await page.getByRole('button', {name: 'Пропустить'}).click()
  await expect(page).toHaveURL('/')
  expect(await saved(page)).toMatchObject({start: 'refresh', look: 'calm', met: true})
  await page.reload()
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(page).toHaveURL('/')
})
test('все вопросы первого запуска можно пропустить', async ({page}) => {
  await page.goto('/start/')
  for (const title of ['Что вам ближе?', 'Какой вид вам нравится?', 'Где вы живёте?']) {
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
  await expect(page.getByText('2 дня подряд')).toBeVisible()
  await expect(page.getByText('40 опыта')).toBeVisible()
})
test('спокойный вид: ни барса, ни серии, ни опыта', async ({page}) => {
  await seed(page, {look: 'calm', xp: 40, days: [day(1), day(0)]})
  await page.goto('/')
  await expect(page.getByRole('link', {name: /Начать урок/})).toBeVisible()
  await expect(page.getByRole('img', {name: /барса/})).toBeHidden()
  await expect(page.getByText('2 дня подряд')).toBeHidden()
  await expect(page.getByText('40 опыта')).toBeHidden()
})
test('уроки открыты сразу, остальные ступени подписаны «Скоро»', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  for (const name of ['Знакомство', 'Вера', 'Жизнь мусульманина']) await expect(page.getByRole('listitem').filter({hasText: name})).toContainText('Скоро')
  await page.getByRole('region', {name: 'Чистота'}).getByRole('link', {name: /Четыре обязательных действия омовения/}).click()
  await expect(page).toHaveURL('/urok/purity-02/')
})
test('начатый урок предлагается продолжить, пройденный отмечен', async ({page}) => {
  await seed(page, {at: {'purity-02': 2}})
  await page.goto('/')
  await expect(page.getByRole('link', {name: /Продолжить урок/})).toHaveAttribute('href', '/urok/purity-02/')
  await page.evaluate(done => localStorage.setItem('put.v1', JSON.stringify({met: true, done})), Object.fromEntries(lessons.map(id => [id, '2026-12-22'])))
  await page.reload()
  await expect(page.getByRole('region', {name: 'Чистота'}).getByRole('link', {name: /Четыре/})).toContainText('пройден')
  await expect(page.getByText('Все готовые уроки пройдены')).toBeVisible()
})
