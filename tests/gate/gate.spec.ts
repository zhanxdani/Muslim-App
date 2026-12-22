import {readdirSync} from 'node:fs'
import {expect, test} from '@playwright/test'
const code = process.env.GATE_CODE!

test('без кода не открывается ни один файл сайта', async ({request}) => {
  const files = readdirSync('out', {recursive: true, withFileTypes: true}).filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`.slice('out'.length))
  expect(files.length).toBeGreaterThan(100)
  const seen: string[] = []
  for (let i = 0; i < files.length; i += 20) {
    await Promise.all(files.slice(i, i + 20).map(async f => { const r = await request.get(encodeURI(f)); if (r.ok()) seen.push(f) }))
  }
  expect(seen.sort()).toEqual(['/apple-icon.png', '/icon-192.png', '/icon-512.png', '/icon-maskable.png', '/icon.svg', '/manifest.webmanifest', '/robots.txt'])
})
test('ссылка из приглашения: вход, урок, потом работа без сети', async ({page, context}) => {
  await page.goto(`/?kod=${code}`)
  await expect(page).toHaveURL(/\/(start\/)?$/)
  expect(page.url()).not.toContain('kod')
  await page.goto('/urok/purity-01/')
  await expect(page.getByRole('heading', {level: 1, name: 'Зачем нужна чистота'})).toBeVisible()
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), {timeout: 30_000}).toBe(true)
  await context.setOffline(true)
  await page.goto('/namaz/fajr/')
  await expect(page.getByText('Начальный такбир')).toBeVisible()
})
test('код руками: неверный не подходит, верный с пробелами впускает туда, куда шли', async ({page}) => {
  await page.goto('/urok/purity-02/')
  await page.getByLabel('Код из приглашения').fill('0000000000')
  await page.getByRole('button', {name: 'Войти'}).click()
  await expect(page.getByRole('status')).toContainText('Код не подошёл')
  await page.getByLabel('Код из приглашения').fill(code.replace(/(....)(....)(..)/, '$1 $2 $3'))
  await page.getByRole('button', {name: 'Войти'}).click()
  await expect(page).toHaveURL(/\/urok\/purity-02\/$/)
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Четыре обязательных действия омовения')
})
test('несуществующая страница после входа: понятный ответ, а не вход', async ({page}) => {
  await page.goto(`/?kod=${code}`)
  const r = await page.goto('/takoy-net/')
  expect(r!.status()).toBe(404)
  await expect(page.getByText('Закрытый показ')).toHaveCount(0)
})
