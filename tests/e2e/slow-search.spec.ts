import {expect, test} from '@playwright/test'
import {seed} from './helpers'

// на медленной связи человек успевает напечатать слово раньше, чем страница проснулась
for (const [url, word] of [['/dua/', 'дорога'], ['/koran/', 'корова'], ['/enciklopediya/', 'намаз'], ['/ramadan/', 'укол']] as const)
  test(`слово, набранное до загрузки программы, находится: ${url}`, async ({page}) => {
    let wake = () => {}
    const slow = new Promise<void>(r => { wake = r })
    await page.route('**/_next/static/**/*.js', async r => { await slow; await r.continue() })
    await seed(page, {})
    await page.goto(url, {waitUntil: 'commit'})
    const box = page.getByRole('searchbox')
    await box.fill(word)
    wake()
    await expect(page.getByText(/^Нашлось/)).toBeVisible()
    await expect(box).toHaveValue(word)
  })
