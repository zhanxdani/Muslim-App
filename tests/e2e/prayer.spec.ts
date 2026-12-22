import {expect, test, type Page} from '@playwright/test'
import {LOOKS, saved, seed} from './helpers'

const url = '/namaz/fajr/'
const title = (page: Page) => page.getByRole('heading', {level: 2})
const tap = async (page: Page, part: number) => {
  const box = (await page.getByTestId('step').boundingBox())!
  await page.mouse.click(box.x + box.width * part, box.y + 60)
}
for (const look of LOOKS)
  test(`шаг показывает позу, слова, перевод и повторы: ${look}`, async ({page}) => {
    await seed(page, {look, sex: 'male'})
    await page.goto(url)
    await expect(page.getByText('Имам ещё не проверил')).toBeVisible()
    await expect(title(page)).toHaveText('Начальный такбир')
    await expect(page.getByRole('img', {name: 'Начальный такбир, для мужчин'})).toBeVisible()
    const arabic = page.locator('[lang=ar]')
    await expect(arabic).toHaveText('اللَّهُ أَكْبَرُ')
    await expect(arabic).toHaveAttribute('dir', 'rtl')
    await expect(page.getByText('Аллааху акбар', {exact: true})).toBeVisible()
    await expect(page.getByText('Аллах превыше всего')).toBeVisible()
    await expect(page.getByRole('button', {name: /звук/i})).toHaveCount(0)
    await page.goto(url + '#r1-ruku')
    await expect(title(page)).toHaveText('Поясной поклон')
    await expect(page.getByText('Повторите 3 раза')).toBeVisible()
    await expect(page.getByText('Ракаат 1 из 2')).toBeVisible()
  })
test('касание справа листает вперёд, слева назад', async ({page}) => {
  await seed(page, {sex: 'male'})
  await page.goto(url)
  await tap(page, 0.9)
  await expect(title(page)).toHaveText('Стояние: восхваление')
  await tap(page, 0.1)
  await expect(title(page)).toHaveText('Начальный такбир')
  await tap(page, 0.1)
  await expect(title(page)).toHaveText('Начальный такбир')
  await page.keyboard.press('ArrowRight')
  await expect(title(page)).toHaveText('Стояние: восхваление')
})
test('переключатель меняет рисунок и пояснение, выбор запоминается', async ({page}) => {
  await seed(page, {})
  await page.goto(url)
  // пока не выбрано, видны оба
  await expect(page.getByRole('img')).toHaveCount(2)
  await expect(page.getByText(/мочек ушей/)).toBeVisible()
  await expect(page.getByText(/до уровня плеч/)).toBeVisible()
  await page.getByRole('radio', {name: 'Для женщин'}).check()
  await expect(title(page)).toHaveText('Начальный такбир')
  await expect(page.getByRole('img', {name: 'Начальный такбир, для женщин'})).toBeVisible()
  await expect(page.getByRole('img')).toHaveCount(1)
  await expect(page.getByText(/мочек ушей/)).toHaveCount(0)
  expect((await saved(page)).sex).toBe('female')
})
test('весь намаз можно пролистать до конца и начать сначала', async ({page}) => {
  await seed(page, {sex: 'female'})
  await page.goto(url)
  const next = page.getByRole('button', {name: 'Дальше'})
  let steps = 1
  for (; await next.isVisible(); steps++) await next.click()
  expect(steps).toBe(21)
  await expect(title(page)).toHaveText('Завершение: приветствие')
  await page.getByRole('button', {name: 'Сначала'}).click()
  await expect(title(page)).toHaveText('Начальный такбир')
})
test('экран не гаснет, пока открыт намаз', async ({page}) => {
  await page.addInitScript(() => {
    const log: string[] = []
    Object.assign(window, {wakeLog: log})
    Object.defineProperty(navigator, 'wakeLock', {value: {request: async (type: string) => { log.push(`on ${type}`); return {release: async () => { log.push('off') }} }}})
  })
  await seed(page, {sex: 'male'})
  await page.goto(url)
  await expect.poll(() => page.evaluate(() => (window as never as {wakeLog: string[]}).wakeLog.includes('on screen'))).toBe(true)
  await page.getByRole('link', {name: 'Закрыть намаз'}).click()
  await expect(page).toHaveURL('/namaz/')
  expect(await page.evaluate(() => { const l = (window as never as {wakeLog: string[]}).wakeLog; return l.filter(x => x === 'off').length === l.filter(x => x === 'on screen').length })).toBe(true)
})
test('список намазов: готовы все шесть', async ({page}) => {
  await seed(page, {})
  await page.goto('/namaz/')
  await expect(page.getByText('Скоро')).toHaveCount(0)
  for (const [name, id] of [['Зухр', 'dhuhr'], ['Аср', 'asr'], ['Магриб', 'maghrib'], ['Иша', 'isha'], ['Витр', 'witr']] as const)
    await expect(page.getByRole('link', {name: new RegExp(name)})).toHaveAttribute('href', `/namaz/${id}/`)
  await page.getByRole('link', {name: /Фаджр/}).click()
  await expect(page).toHaveURL(url)
})
