import {expect, test, type Page} from '@playwright/test'
import {qiblaFrom} from '../../src/qibla/where'
import {LOOKS, saved, seed} from './helpers'

const NOON = '2027-06-24T12:00:00+02:00'
/** Ни один запрос не должен уносить место человека: собираем все адреса и тела запросов. */
async function open(page: Page, url: string, p: object = {}, when = NOON) {
  const sent: string[] = []
  page.on('request', r => sent.push(decodeURIComponent(r.url()) + (r.postData() ?? '')))
  await page.clock.setFixedTime(new Date(when))
  await page.route('https://api.muftyat.kz/**', r => r.abort())
  await page.route('**/api/times-kg?*', r => r.fulfill({status: 502, json: {error: 'muftiyat'}}))
  await seed(page, {cityId: null, ...p})
  await page.goto(url)
  return sent
}
const row = (page: Page, name: string) => page.locator('.times-list').getByRole('listitem').filter({hasText: name})
const minutes = (s: string) => { const [h, m] = s.match(/(\d\d):(\d\d)/)!.slice(1).map(Number); return h! * 60 + m! }
const turnOf = (page: Page) => page.locator('.dial').evaluate(e => Number(getComputedStyle(e).getPropertyValue('--h')))
/** На сколько градусов сейчас повёрнут коврик: настоящий, посреди движения тоже. */
const rug = (page: Page) => page.locator('.dial .aim').first().evaluate(e => { const m = new DOMMatrix(getComputedStyle(e).transform); return (Math.atan2(m.b, m.a) * 180 / Math.PI + 360) % 360 })

test('Берлин выбран кнопкой: время летнее, способ своей страны, кибла и закят перестроились', async ({page}) => {
  await open(page, '/vremya/')
  await page.getByRole('list', {name: 'Европа'}).getByRole('button', {name: 'Берлин', exact: true}).click()
  await expect(page.getByText('Берлин, 12:00')).toBeVisible()
  // полдень в Берлине летом в 13:08, а не в 12:08: часы переведены
  expect(Math.abs(minutes(await row(page, 'Зухр').innerText()) - (13 * 60 + 9))).toBeLessThanOrEqual(2)
  await expect(page.getByText('Расчёт по способу Всемирной исламской лиги', {exact: false})).toBeVisible()
  await expect(page.getByText('Летом ночь здесь короткая', {exact: false})).toBeVisible()
  await page.goto('/kibla/')
  await expect(page.getByText('Кибла: юго-восток, 137°')).toBeVisible()
  await page.goto('/zakyat/')
  await expect(page.getByRole('radio', {name: 'Евро'})).toBeChecked()
})
test('рамадан в другой стране: сказано, что день начала может отличаться; дома этого нет', async ({page}) => {
  await open(page, '/vremya/', {}, '2027-01-20T12:00:00+01:00')
  const note = page.getByText('Дни посчитаны по Кыргызстану и Казахстану', {exact: false})
  for (const [city, there] of [['Берлин', 1], ['Бишкек', 0]] as const) {
    await page.goto('/vremya/')
    if (there === 0) await page.getByRole('button', {name: 'Сменить город'}).click()
    await page.getByRole('button', {name: city, exact: true}).click()
    await expect(page.locator('.times-list')).toBeVisible()
    await page.goto('/ramadan/')
    await expect(page.getByText('До рамадана')).toBeVisible()
    await expect(note, city).toHaveCount(there)
  }
})
test('способ расчёта свой у каждой страны', async ({page}) => {
  await open(page, '/vremya/')
  for (const [city, by] of [['Москва', 'как для мечетей Москвы'], ['Стамбул', 'по способу Турции'], ['Мекка', 'по календарю Умм аль-Кура'], ['Париж', 'близкий к расписаниям Лондона, Парижа']] as const) {
    await page.getByLabel('Город или село').fill(city)
    await page.locator('.city .rows button').first().click()
    await expect(page.getByRole('status').filter({hasText: 'Сверьтесь'}), city).toContainText(by)
    await page.getByRole('button', {name: 'Сменить город'}).click()
  }
})
test('все столицы Европы открываются одной кнопкой', async ({page}) => {
  await open(page, '/vremya/')
  const list = page.getByRole('list', {name: 'Европа'})
  await expect(list.getByRole('button')).toHaveCount(13)
  await page.getByRole('button', {name: 'Все столицы'}).click()
  for (const city of ['Рейкьявик', 'Лиссабон', 'Афины', 'Сараево', 'Тирана', 'Киев', 'Хельсинки', 'Валлетта']) await expect(list.getByRole('button', {name: city, exact: true})).toBeVisible()
  expect(await list.getByRole('button').count()).toBeGreaterThan(44)
})
test('поиск понимает латиницу, местное написание и опечатку', async ({page}) => {
  await open(page, '/vremya/')
  for (const [q, city] of [['Munich', 'Мюнхен'], ['münchen', 'Мюнхен'], ['Roma', 'Рим'], ['берлн', 'Берлин'], ['санкт петербург', 'Санкт-Петербург']] as const) {
    await page.getByLabel('Город или село').fill(q)
    await expect(page.locator('.city .rows button').first(), q).toContainText(city)
  }
})
test.describe('телефон знает место', () => {
  test.use({geolocation: {latitude: 48.9356, longitude: 2.3539}, permissions: ['geolocation']})
  test('«Где я сейчас»: место определено, время и кибла по нему, наружу оно не ушло', async ({page}) => {
    const sent = await open(page, '/vremya/')
    await page.getByRole('button', {name: 'Где я сейчас'}).click()
    await expect(page.getByText(/^Моё место \(.+\), 12:00$/)).toBeVisible()
    expect((await saved(page)).cityId, 'номер «моего места» ничего о нём не говорит').toBe(-1)
    await page.goto('/kibla/')
    await expect(page.getByText(`Кибла: восток, ближе к югу, ${Math.round(qiblaFrom(48.936, 2.354).bearing)}°`)).toBeVisible()
    await page.goto('/vremya/')
    await expect(page.getByText(/^Моё место \(.+\), 12:00$/)).toBeVisible()
    for (const s of sent) expect(s).not.toMatch(/48[.,]9[34]|2[.,]35/)
  })
  test('переехал: при следующем заходе время уже по новому месту', async ({page, context}) => {
    await open(page, '/vremya/')
    await page.getByRole('button', {name: 'Где я сейчас'}).click()
    await expect(page.getByText(/^Моё место \(.+\), 12:00$/)).toBeVisible()
    await context.setGeolocation({latitude: 42.8746, longitude: 74.5698})
    await page.reload()
    await expect(page.getByText('Моё место (Бишкек), 16:00')).toBeVisible()
    await page.goto('/kibla/')
    await expect(page.getByText(`Кибла: запад, ближе к югу, ${Math.round(qiblaFrom(42.875, 74.57).bearing)}°`)).toBeVisible()
  })
})
test('место не дали: сказано, что делать, и выбор остаётся', async ({page}) => {
  await page.addInitScript(() => { navigator.geolocation.getCurrentPosition = (_, no) => no!({code: 1, message: '', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3} as GeolocationPositionError) })
  await open(page, '/vremya/')
  await page.getByRole('button', {name: 'Где я сейчас'}).click()
  await expect(page.getByText('Телефон не дал узнать место', {exact: false})).toBeVisible()
  await page.getByRole('button', {name: 'Бишкек', exact: true}).click()
  await expect(page.locator('.times-list')).toBeVisible()
})
test('своё место по числам с карты: сохраняется, остаётся в списке, убирается', async ({page}) => {
  const sent = await open(page, '/vremya/')
  await page.getByText('Добавить своё место').click()
  await page.getByLabel('Как назвать').fill('Дача')
  await page.getByRole('button', {name: 'Сохранить место'}).click()
  await expect(page.getByText('Нужны два числа', {exact: false})).toBeVisible()
  await page.getByLabel('Числа с карты').fill('52.6123, 13.9071')
  await expect(page.getByText(/^Рядом .+, там сейчас 12:00\.$/)).toBeVisible()
  await page.getByRole('button', {name: 'Сохранить место'}).click()
  await expect(page.getByText('Дача, 12:00')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Дача, 12:00')).toBeVisible()
  await page.goto('/kibla/')
  await expect(page.locator('.where')).toContainText('Дача')
  await page.getByRole('button', {name: 'Сменить город'}).click()
  await page.getByRole('list', {name: 'Кыргызстан и Казахстан'}).getByRole('button', {name: 'Ош', exact: true}).click()
  await expect(page.locator('.where')).toContainText('Ош')
  await page.getByRole('button', {name: 'Сменить город'}).click()
  await page.getByRole('list', {name: 'Мои места'}).getByRole('button', {name: 'Дача', exact: true}).click()
  await expect(page.locator('.where')).toContainText('Дача')
  await page.getByRole('button', {name: 'Сменить город'}).click()
  await page.getByRole('button', {name: 'Убрать: Дача'}).click()
  await expect(page.getByRole('list', {name: 'Мои места'})).toHaveCount(0)
  for (const s of sent) expect(s).not.toMatch(/52[.,]61|13[.,]90/)
})
test('на границе человек сам говорит, чьё здесь время', async ({page}) => {
  await open(page, '/vremya/')
  await page.getByText('Добавить своё место').click()
  await page.getByLabel('Числа с карты').fill('42.95, 74.72')
  const clock = page.getByLabel('Какое здесь время')
  await expect(clock.locator('option')).toHaveCount(2)
  const names = await clock.locator('option').allTextContents()
  expect(names.map(n => n.slice(-5)).sort()).toEqual(['15:00', '16:00'])
  await clock.selectOption(String(names.findIndex(n => n.endsWith('16:00'))))
  await page.getByRole('button', {name: 'Сохранить место'}).click()
  await expect(page.getByText('Моё место, 16:00')).toBeVisible()
})
test('сменили город: коврик плавно разворачивается к новой стороне', async ({page}) => {
  await open(page, '/kibla/', {cityId: 20001})
  const from = qiblaFrom(42.8746, 74.5698).bearing
  await expect.poll(() => rug(page)).toBeCloseTo(from, 0)
  await page.getByRole('button', {name: 'Сменить город'}).click()
  await page.getByRole('button', {name: 'Берлин', exact: true}).click()
  await expect(page.getByText('Кибла: юго-восток, 137°')).toBeVisible()
  const seen: number[] = []
  for (let i = 0; i < 12; i++) { seen.push(await rug(page)); await page.waitForTimeout(40) }
  expect(seen.some(a => a > 145 && a < from - 5), `по дороге: ${seen.map(Math.round)}`).toBe(true)
  await expect.poll(() => rug(page)).toBeCloseTo(136.6, 0)
})
for (const look of LOOKS) test(`круг без компаса поворачивают рукой и стрелками, ${look}`, async ({page}) => {
  await open(page, '/kibla/', {cityId: 20001, look})
  const told = page.locator('.turn-to'), back = page.getByRole('button', {name: 'Вернуть север наверх'})
  await expect(told).toHaveText('Север сверху, коврик повёрнут к Каабе.')
  await expect(back).toHaveCount(0)
  await page.getByRole('button', {name: 'Повернуть круг вправо'}).click()
  await page.getByRole('button', {name: 'Повернуть круг вправо'}).press('Enter')
  expect(await turnOf(page)).toBe(-30)
  await expect(told).toHaveText('Поставьте солнце на круге туда, где оно на самом деле: коврик покажет киблу.')
  await back.click()
  expect(await turnOf(page)).toBe(0)
  await expect(told).toHaveText('Север сверху, коврик повёрнут к Каабе.')
  // за синий край: с верха круга на правый бок, это четверть оборота
  const b = (await page.locator('.dial-box').boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2, r = b.width * .4
  await page.mouse.move(x, y - r); await page.mouse.down()
  for (let a = 10; a <= 90; a += 10) await page.mouse.move(x + r * Math.sin(a * Math.PI / 180), y - r * Math.cos(a * Math.PI / 180))
  await page.mouse.up()
  expect(await turnOf(page)).toBeCloseTo(-90, 0)
  await page.mouse.move(x, y)
  expect(await turnOf(page), 'отпустили, и круг стоит').toBeCloseTo(-90, 0)
})
test('пальцем за середину круга страница прокручивается, круг не мешает', async ({page}) => {
  await open(page, '/kibla/', {cityId: 20001})
  await expect(page.locator('.dial')).toBeVisible()
  const touch = await page.locator('.dial-box').evaluate(box => {
    const b = box.getBoundingClientRect(), what = (dy: number) => document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2 - dy)!
    return [what(0), what(b.height * .4)].map(e => getComputedStyle(e).touchAction)
  })
  expect(touch).toEqual(['auto', 'none'])
})
test('на юге ночью Полярной звезды нет ни в словах, ни на круге', async ({page}) => {
  await open(page, '/vremya/')
  await page.getByLabel('Город или село').fill('Сидней')
  await page.locator('.city .rows button').first().click()
  await expect(page.locator('.times-list')).toBeVisible()
  await page.goto('/kibla/')
  await expect(page.getByText(/^Кибла: запад, 27\d°$/)).toBeVisible()
  await expect(page.getByRole('heading', {name: 'Ночью в южных краях'})).toBeVisible()
  await expect(page.locator('.star-mark')).toHaveCount(0)
  await expect(page.getByRole('heading', {name: /^До Мекки 13\s\d{3} км$/})).toBeVisible()
})
test('Америка: солнце над Каабой видно только днём, поэтому о нём не говорим; карта целая', async ({page}) => {
  await open(page, '/vremya/')
  await page.getByRole('button', {name: 'Нью-Йорк', exact: true}).click()
  await expect(page.locator('.times-list')).toBeVisible()
  await page.goto('/kibla/')
  await expect(page.getByText('Кибла: восток, ближе к северу, 58°')).toBeVisible()
  await expect(page.getByRole('heading', {name: 'Солнце над Каабой'})).toHaveCount(0)
  await expect(page.getByText(/через каждые 2\s000\sкм/)).toBeVisible()
  await expect(page.locator('.qib-map .soil')).toBeAttached()
})
test('выбор места по-кыргызски', async ({page}) => {
  await open(page, '/ky/vremya/', {lang: 'ky'})
  await expect(page.getByRole('button', {name: 'Мен азыр кайдамын'})).toBeVisible()
  await page.getByRole('button', {name: 'Берлин', exact: true}).click()
  await expect(page.getByText('Берлин, 12:00')).toBeVisible()
  await page.goto('/ky/kibla/')
  await expect(page.getByRole('button', {name: 'Тегеректи оңго буруу'})).toBeVisible()
})
