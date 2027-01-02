import {expect, test} from '@playwright/test'
import {LOOKS, seed} from './helpers'

/* Кнопки и переключатели: выбранное отмечает капля, она перетекает с места на место. Нажатое место светится. */
const near = (a: {x: number; y: number; width: number; height: number}, b: typeof a) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.width - b.width), Math.abs(a.height - b.height))
for (const look of LOOKS) test(`переключатель: капля лежит под выбранным и перетекает к новому: ${look}`, async ({page}) => {
  await seed(page, {look})
  await page.goto('/profil/')
  const goal = page.getByRole('group', {name: 'Цель на день'}), blob = goal.locator('.blob'), item = (name: string) => goal.locator('label', {hasText: name})
  const gap = async (name: string) => near((await blob.boundingBox())!, (await item(name).boundingBox())!)
  await goal.scrollIntoViewIfNeeded()
  await expect.poll(() => gap('10 опыта')).toBeLessThan(1.5)
  const wide = await goal.evaluate(async el => {
    const blob = el.querySelector('.blob')!, still = blob.getBoundingClientRect().width, seen: number[] = []
    el.querySelectorAll<HTMLInputElement>('input')[2]!.click()
    for (let i = 0; i < 30; i++) { await new Promise(requestAnimationFrame); seen.push(blob.getBoundingClientRect().width / still) }
    return Math.max(...seen)
  })
  expect(wide, 'по дороге вытянулась').toBeGreaterThan(1.15)
  await expect.poll(() => gap('30 опыта')).toBeLessThan(1.5)
  await page.setViewportSize({width: 360, height: 740})
  await expect.poll(() => gap('30 опыта'), 'повернули телефон: капля на месте').toBeLessThan(1.5)
})
test('отметки намазов: каждая закрашивается сама', async ({page}) => {
  await seed(page, {})
  await page.goto('/profil/')
  const day = page.getByRole('group', {name: 'Сегодня'}), face = (name: string) => day.locator('label', {hasText: name}).locator('span').evaluate(e => [getComputedStyle(e).color, getComputedStyle(e).backgroundImage].join())
  const empty = await face('Фаджр')
  expect(await face('Зухр')).toBe(empty)
  await day.getByRole('checkbox', {name: 'Фаджр'}).check()
  await expect.poll(() => face('Фаджр')).not.toBe(empty)
  expect(await face('Фаджр')).toContain('gradient')
  expect(await face('Зухр')).toBe(empty)
})
test('кто просил без движения: капля переставляется сразу', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await seed(page, {})
  await page.goto('/profil/')
  const goal = page.getByRole('group', {name: 'Цель на день'})
  await goal.getByRole('radio').nth(2).check()
  expect(near((await goal.locator('.blob').boundingBox())!, (await goal.locator('label').nth(2).boundingBox())!)).toBeLessThan(1.5)
})
test('свет расходится из-под пальца, кнопка пружинит', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  const btn = page.getByRole('link', {name: 'Начать урок'}), b = (await btn.boundingBox())!
  await page.mouse.move(b.x + 30, b.y + 20)
  await page.mouse.down()
  expect(await btn.evaluate(e => [e.style.getPropertyValue('--px'), e.style.getPropertyValue('--py')])).toEqual(['30px', '20px'])
  await expect.poll(() => btn.evaluate(e => +getComputedStyle(e).scale)).toBeLessThan(0.97)
  await page.mouse.move(5, 5)
  await page.mouse.up()
  await expect.poll(() => btn.evaluate(e => getComputedStyle(e).scale)).toMatch(/^(none|1)$/)
})
