import {expect, test, type Browser, type BrowserContextOptions, type Page} from '@playwright/test'
import {OFFER, seed} from './helpers'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.3 Mobile/15E148 Safari/604.1'
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'
const ONE = {cityId: 20001, done: {'intro-01': '2026-12-20'}}
const phone = {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, timezoneId: 'Asia/Bishkek'}
async function open(browser: Browser, url: string, progress: object, more: BrowserContextOptions = {userAgent: IPHONE}, init?: () => void) {
  const page = await (await browser.newContext({...phone, ...more, baseURL: 'http://localhost:4173'})).newPage()
  if (init) await page.addInitScript(init)
  await seed(page, progress)
  await page.goto(url)
  return page
}
const strip = (page: Page) => page.getByRole('region', {name: 'Поставьте «Путь» на телефон'})
const title = (page: Page, name: string) => page.getByRole('heading', {name})

test('на главной зовут поставить на телефон после первого урока, и «Не сейчас» запоминается', async ({browser}) => {
  const page = await open(browser, '/', ONE)
  await expect(strip(page)).toBeVisible()
  await strip(page).getByRole('button', {name: 'Не сейчас'}).click()
  await expect(strip(page)).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('link', {name: /^До рамадана|^Рамадан/}).first()).toBeVisible()
  await expect(strip(page)).toHaveCount(0)
})
test('новичка, открытого со значка и на компьютере не зовут, а вопрос о городе идёт первым', async ({browser}) => {
  for (const [progress, more, init] of [
    [{cityId: 20001}, {userAgent: IPHONE}, undefined],
    [ONE, {userAgent: IPHONE}, () => { Object.defineProperty(navigator, 'standalone', {value: true}) }],
    [ONE, {isMobile: false, hasTouch: false}, undefined],
    [{...ONE, cityId: null}, {userAgent: IPHONE}, undefined],
  ] as const) {
    const page = await open(browser, '/', progress, more, init)
    await expect(page.locator('[data-wait=yes]')).toHaveCount(0)
    await page.waitForTimeout(300)
    await expect(strip(page)).toHaveCount(0)
    await page.context().close()
  }
})
test('ответили про город: карточка об установке не выскакивает следом', async ({browser}) => {
  const page = await open(browser, '/', {...ONE, cityId: null})
  await page.getByRole('region', {name: 'Где вы живёте?'}).getByRole('button', {name: 'Бишкек'}).click()
  await expect(page.getByRole('link', {name: /^Бишкек/})).toBeVisible()
  await expect(strip(page)).toHaveCount(0)
  await page.reload()
  await expect(strip(page)).toBeVisible()
})
test('iPhone: четыре шага, сначала сохранить прогресс, вход попросят ещё раз', async ({browser}) => {
  const page = await open(browser, '/', ONE)
  await strip(page).getByRole('link', {name: 'Как поставить'}).click()
  await expect(page).toHaveURL('/ustanovka/')
  await expect(page.getByRole('radio', {name: 'iPhone'})).toBeChecked()
  await expect(page.locator('.tap-steps h3')).toHaveText(['Нажмите «•••», потом «Поделиться»', 'Выберите «На экран „Домой“»', 'Нажмите «Добавить»', 'Откройте «Путь» со значка'])
  await expect(title(page, 'Сначала сохраните прогресс')).toBeVisible()
  await expect(page.getByText('приложение попросит войти ещё раз')).toBeVisible()
  await expect(page.getByRole('button', {name: 'Установить'})).toHaveCount(0)
  await page.getByRole('link', {name: 'Перенести файлом'}).click()
  await expect(page).toHaveURL('/profil/#transfer')
  await expect(title(page, 'Копия в файле')).toBeInViewport()
})
test('iPhone без пройденных уроков: терять нечего, и о прогрессе ни слова', async ({browser}) => {
  const page = await open(browser, '/ustanovka/', {cityId: 20001})
  await expect(page.locator('.tap-steps li')).toHaveCount(4)
  await expect(title(page, 'Сначала сохраните прогресс')).toHaveCount(0)
})
test('Android: одна кнопка, после согласия «Готово»', async ({browser}) => {
  const page = await open(browser, '/ustanovka/', ONE, {userAgent: ANDROID})
  await expect(page.getByRole('radio', {name: 'Android'})).toBeChecked()
  await expect(title(page, 'Как поставить')).toBeVisible()
  await page.evaluate(OFFER)
  await expect(title(page, 'Можно поставить сразу')).toBeVisible()
  await expect(title(page, 'Или через меню браузера')).toBeVisible()
  await page.getByRole('button', {name: 'Установить'}).click()
  await expect(title(page, 'Готово')).toBeVisible()
  expect(await page.evaluate('window.putShown')).toBe(1)
  await expect(page.getByText('приложение попросит войти ещё раз')).toHaveCount(0)
})
test('Android: отказался в окне браузера, страница не говорит «Готово»', async ({browser}) => {
  const page = await open(browser, '/', ONE, {userAgent: ANDROID})
  await page.evaluate(`window.putSays = 'dismissed'`)
  await page.evaluate(OFFER)
  await strip(page).getByRole('button', {name: 'Установить'}).click()
  await expect(strip(page).getByRole('link', {name: 'Как поставить'})).toBeVisible()
  await expect(title(page, 'Готово')).toHaveCount(0)
})
test('предложение пришло раньше программы и не потерялось', async ({browser}) => {
  const page = await (await browser.newContext({...phone, userAgent: ANDROID, baseURL: 'http://localhost:4173'})).newPage()
  await seed(page, ONE)
  await page.addInitScript(`document.addEventListener('readystatechange', () => { if (document.readyState === 'interactive') ${OFFER} })`)
  await page.goto('/ustanovka/')
  await expect(title(page, 'Можно поставить сразу')).toBeVisible()
})
test('внутри Telegram сначала говорят открыть в браузере и дают адрес', async ({browser}) => {
  const page = await open(browser, '/ustanovka/', ONE, {userAgent: ANDROID, permissions: ['clipboard-read', 'clipboard-write']}, () => { (window as unknown as {TelegramWebview: object}).TelegramWebview = {} })
  await expect(title(page, 'Сайт открыт внутри другой программы')).toBeVisible()
  await page.getByRole('button', {name: 'Скопировать адрес'}).click()
  await expect(page.getByText('Адрес скопирован')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('http://localhost:4173/ustanovka/')
})
test('открыто со значка: ставить больше нечего, из профиля вход убран', async ({browser}) => {
  const page = await open(browser, '/ustanovka/', ONE, {userAgent: IPHONE}, () => { Object.defineProperty(navigator, 'standalone', {value: true}) })
  await expect(title(page, 'Вы уже в приложении')).toBeVisible()
  await expect(page.locator('.tap-steps')).toHaveCount(0)
  await page.goto('/profil/')
  await expect(title(page, 'Копия в файле')).toBeVisible()
  await expect(page.getByRole('link', {name: /^Приложение на телефон/})).toHaveCount(0)
})
test('из профиля вход есть всегда, по-кыргызски страница своя', async ({browser}) => {
  const page = await open(browser, '/ky/profil/', {...ONE, lang: 'ky'})
  await page.getByRole('link', {name: /^Телефонго орнотуу/}).click()
  await expect(page).toHaveURL('/ky/ustanovka/')
  await expect(page.getByRole('heading', {level: 1, name: 'Телефонго орнотуу'})).toBeVisible()
  await expect(page.locator('.tap-steps li')).toHaveCount(4)
  await expect(page.getByText('Кадимки', {exact: false})).toHaveCount(0)
})
test('верхняя полоса телефона продолжает небо и меняется вместе с ним', async ({browser}) => {
  const page = await open(browser, '/', ONE), bar = () => page.evaluate(() => document.querySelector<HTMLMetaElement>('meta[name=theme-color]')?.content)
  const top = () => page.evaluate(() => getComputedStyle(document.querySelector('.shell .sky')!).getPropertyValue('--s1').trim())
  await expect.poll(bar).toBe(await top())
  const was = await bar()
  await page.evaluate(() => { document.documentElement.dataset.look = 'calm' })
  await expect.poll(async () => { const [a, b] = [await bar(), await top()]; return a !== was && a === b }).toBe(true)
  await page.goto('/urok/purity-02/')
  await expect.poll(bar).toBe(await page.evaluate(() => getComputedStyle(document.body).backgroundColor))
  expect(await page.locator('meta[name=theme-color]').count()).toBe(1)
})
for (const [width, scale] of [[340, 1], [390, 1.3], [768, 1], [1280, 1.3]] as const) test(`страница установки не шире экрана: ${width}, текст ×${scale}`, async ({browser}) => {
  const page = await open(browser, '/ustanovka/', {...ONE, scale}, {userAgent: IPHONE, viewport: {width, height: 800}})
  for (const os of ['iPhone', 'Android', 'Компьютер']) {
    await page.getByRole('radio', {name: os}).check()
    await expect(page.locator('.tap-steps li').first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), os).toBeLessThanOrEqual(0)
    expect(await page.locator('.shot').evaluateAll(all => all.filter(x => x.scrollWidth > x.clientWidth + 1).length), os).toBe(0)
  }
})
