import {globSync, readFileSync} from 'node:fs'
import {expect, test, type Page} from '@playwright/test'
import {loadContent} from '../../src/content/load'
import type {Question} from '../../src/content/schema'
import {LOOKS, saved, seed} from './helpers'

// Каждый настоящий урок, намаз и проверка проходятся от начала до конца так, как это делает человек.
const {lessons, guides, tests} = loadContent('preview')
const next = (page: Page) => page.getByRole('button', {name: 'Дальше', exact: true})
const fits = async (page: Page, where: string) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where}: экран не едет вбок`).toBe(true)
const answer = async (page: Page, q: Question) => {
  await expect(page.getByRole('heading', {name: q.prompt, exact: true})).toBeVisible()
  await page.getByRole('button', {name: q.options[q.answer]!, exact: true}).click()
  await expect(page.getByRole('status')).toContainText('Верно')
  await expect(page.getByRole('status')).toContainText(q.explain)
  await next(page).click()
}
test.use({viewport: {width: 340, height: 740}})

lessons.forEach((l, i) =>
  test(`урок ${l.id}: ${l.title}`, async ({page}) => {
    await seed(page, {look: LOOKS[i % 2]})
    await page.goto(`/urok/${l.id}/`)
    await expect(page.getByRole('heading', {level: 1})).toHaveText(l.title)
    for (const c of l.cards) {
      await expect(page.getByRole('heading', {level: 2, name: c.title, exact: true})).toBeVisible()
      await expect(page.getByText(c.body, {exact: true})).toBeVisible()
      if (c.assetId || c.pose) await expect(page.getByRole('img').first()).toBeVisible()
      await fits(page, c.title)
      await next(page).click()
    }
    for (const q of l.questions) { await answer(page, q); await fits(page, q.prompt) }
    await expect(page.getByRole('heading', {name: 'Урок пройден'})).toBeVisible()
    await fits(page, 'источники')
  }))
guides.forEach((g, i) =>
  test(`намаз ${g.id}: все шаги`, async ({page}) => {
    await seed(page, {look: LOOKS[i % 2]})
    // здесь сверяются тексты, а не движение фигуры: его проверяет figure.spec.ts
    await page.emulateMedia({reducedMotion: 'reduce'})
    await page.goto(`/namaz/${g.id}/`)
    for (const [n, s] of g.steps.entries()) {
      await expect(page.getByRole('heading', {level: 2})).toHaveText(s.title)
      await expect(page.getByText(`Ракаат ${s.rakat} из ${g.rakats}`)).toBeVisible()
      await fits(page, s.id)
      if (n < g.steps.length - 1) await next(page).click()
    }
    await expect(page.getByRole('button', {name: 'Сначала'})).toBeVisible()
  }))
tests.forEach(t =>
  test(`проверка ступени ${t.stage}: десять верных ответов`, async ({page}) => {
    await seed(page, {})
    await page.goto(`/stupen/${t.stage}/proverka/`)
    for (const q of t.questions) await answer(page, q)
    await expect(page.getByText('10 из 10')).toBeVisible()
    expect((await saved(page)).tests[t.stage]).toBeTruthy()
  }))

test('цитаты для имама не уходят ни на одну страницу', () => {
  for (const site of ['out', 'out-public']) {
    const files = globSync(`${site}/**/*.{html,txt}`)
    expect(files.length).toBeGreaterThan(20)
    expect(files.filter(f => /\\?"quote\\?":\\?"(?!\$undefined)/.test(readFileSync(f, 'utf8')))).toEqual([])
  }
})
