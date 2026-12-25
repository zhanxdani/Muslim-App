import {expect, test, type Page} from '@playwright/test'
import {loadContent} from '../../src/content/load'
import type {Question} from '../../src/content/schema'
import {t} from '../../src/i18n/ky'
import {LOOKS, saved, seed} from './helpers'

// Каждый кыргызский урок и каждая проверка проходятся от начала до конца так, как это делает человек.
const {lessons, tests} = loadContent('preview', undefined, 'ky')
const next = (page: Page) => page.getByRole('button', {name: t.next, exact: true})
const fits = async (page: Page, where: string) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where}: экран не едет вбок`).toBe(true)
const answer = async (page: Page, q: Question) => {
  await expect(page.getByRole('heading', {name: q.prompt, exact: true})).toBeVisible()
  await page.getByRole('button', {name: q.options[q.answer]!, exact: true}).click()
  await expect(page.getByRole('status')).toContainText(t.question.right)
  await expect(page.getByRole('status')).toContainText(q.explain)
  await next(page).click()
}
test.use({viewport: {width: 340, height: 740}})

lessons.forEach((l, i) =>
  test(`кыргызский урок ${l.id}: ${l.title}`, async ({page}) => {
    await seed(page, {look: LOOKS[i % 2], lang: 'ky'})
    await page.goto(`/ky/urok/${l.id}/`)
    await expect(page.getByRole('heading', {level: 1})).toHaveText(l.title)
    for (const c of l.cards) {
      await expect(page.getByRole('heading', {level: 2, name: c.title, exact: true})).toBeVisible()
      await expect(page.getByText(c.body, {exact: true})).toBeVisible()
      await fits(page, c.title)
      await next(page).click()
    }
    for (const q of l.questions) { await answer(page, q); await fits(page, q.prompt) }
    await expect(page.getByRole('heading', {name: t.lesson.done})).toBeVisible()
    await fits(page, 'источники')
  }))
tests.forEach(x =>
  test(`кыргызская проверка ступени ${x.stage}: десять верных ответов`, async ({page}) => {
    await seed(page, {lang: 'ky'})
    await page.goto(`/ky/stupen/${x.stage}/proverka/`)
    for (const q of x.questions) await answer(page, q)
    expect((await saved(page)).tests[x.stage]).toBeTruthy()
  }))
test('урок, пройденный по-кыргызски, засчитан и в русской версии: номера уроков общие', async ({page}) => {
  const l = lessons[0]!
  await seed(page, {lang: 'ky'})
  await page.goto(`/ky/urok/${l.id}/`)
  for (const _ of l.cards) await next(page).click()
  for (const q of l.questions) await answer(page, q)
  await expect(page.getByRole('heading', {name: t.lesson.done})).toBeVisible()
  expect(Object.keys((await saved(page)).done)).toContain(l.id)
})
