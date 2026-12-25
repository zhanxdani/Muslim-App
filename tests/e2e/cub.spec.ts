import {expect, test} from '@playwright/test'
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
