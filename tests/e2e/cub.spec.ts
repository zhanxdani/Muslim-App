import {expect, test, type Page} from '@playwright/test'
import {loadContent} from '../../src/content/load'
import {seed} from './helpers'

test('барс на главной отвечает на касание: каждый раз по-новому, и снова готов', async ({page}) => {
  await page.route('https://api.muftyat.kz/**', r => r.abort())
  await seed(page, {cityId: 72})
  await page.goto('/')
  const cub = page.locator('.hero .cub')
  await expect(cub).toBeVisible()
  await expect(cub).not.toHaveAttribute('data-move')
  const seen: string[] = []
  for (let i = 0; i < 3; i++) {
    await cub.click()
    const move = await cub.getAttribute('data-move')
    expect(move).toBeTruthy()
    seen.push(move!)
    // движение заканчивается само, барс возвращается к обычному покою
    await expect(cub).not.toHaveAttribute('data-move', /./, {timeout: 3000})
  }
  expect(new Set(seen).size).toBe(3)
})
test('барс в спокойном виде не показывается и ничего не ломает', async ({page}) => {
  await page.route('https://api.muftyat.kz/**', r => r.abort())
  await seed(page, {cityId: 72, look: 'calm'})
  await page.goto('/')
  await expect(page.locator('.hero .cub')).toBeHidden()
})

const lesson = loadContent('preview').lessons.find(l => l.id === 'purity-02')!, right = lesson.questions[0]!.answer
async function ask(page: Page, look = 'playful') {
  await page.route('https://api.muftyat.kz/**', r => r.abort())
  await seed(page, {cityId: 72, look, at: {'purity-02': 99}})
  await page.goto('/urok/purity-02/')
  await expect(page.locator('.ask')).toBeVisible()
}
test('в уроке барс рядом с самого вопроса и радуется верному ответу', async ({page}) => {
  await ask(page)
  const mate = page.locator('.peek')
  await expect(mate).toBeVisible()
  await expect(mate).not.toHaveAttribute('data-mood')
  await expect(mate.locator('.pip')).toHaveCount(0)
  const nav = page.viewportSize()!.height, box = (await mate.boundingBox())!
  expect(box.y + box.height).toBeLessThanOrEqual(nav)
  await page.locator('.opt').nth(right).click()
  await expect(mate).toHaveAttribute('data-mood', 'glad')
  await expect(mate.locator('.pip')).toHaveCount(5)
  // барс не закрывает ни ответ, ни кнопку
  await expect.poll(() => page.evaluate(() => document.querySelector('.peek')!.getBoundingClientRect().bottom - document.querySelector('.tell [role=status]')!.getBoundingClientRect().top)).toBeLessThanOrEqual(1)
  // на следующем вопросе он снова просто смотрит
  await page.getByRole('button', {name: 'Дальше'}).click()
  await expect(mate).not.toHaveAttribute('data-mood')
  await expect(mate.locator('.pip')).toHaveCount(0)
})
test('на ошибку барс отвечает мягко: без искр, думает вместе с человеком', async ({page}) => {
  await ask(page)
  await page.locator('.opt').nth(right === 0 ? 1 : 0).click()
  await expect(page.locator('.peek')).toHaveAttribute('data-mood', 'kind')
  await expect(page.locator('.peek .pip')).toHaveCount(0)
})
test('в спокойном виде барса в уроке нет', async ({page}) => {
  await ask(page, 'calm')
  await expect(page.locator('.peek')).toBeHidden()
})
