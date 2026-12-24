import {expect, test} from 'vitest'
import {goldFrom, prices} from '../../gate/price'

const row = (date: string, price: string) => `<tr>\n<td>1</td>\n<td><span class="text-green"></span></td>\n<td>${date}</td>\n   <td>${price}</td>\n</tr>`
const page = (...rows: string[]) => `<title>Стоимость 1 грамма золота в теңге | Национальный Банк Казахстана</title><table>${rows.join('')}</table>`
const good = page(row('2026-12-24', '53 479.78'), row('2026-12-23', '53 503.49')), ask = (method = 'GET') => new Request('https://put.example/api/price', {method})
const NOON = Date.parse('2026-12-24T12:00:00Z'), HOUR = 3_600_000

test('цена берётся из самой свежей строки таблицы банка', () => {
  expect(goldFrom(good, NOON)).toEqual({gold: 53_479.78, date: '2026-12-24'})
  expect(goldFrom(page(row('2026-12-23', '53 503.49'), row('2026-12-24', '53&nbsp;479.78')), NOON)).toEqual({gold: 53_479.78, date: '2026-12-24'})
})
test('чужая страница, пустая таблица, нелепая цена и будущая дата не принимаются', () => {
  for (const html of ['', 'Ведутся работы', page(), good.replace('1 грамма золота', '1 унции'), page(row('2026-12-24', '0.00')), page(row('2027-02-01', '53 479.78')), page(row('2026-99-99', '53 479.78'))]) expect(goldFrom(html, NOON), html.slice(0, 60)).toBeNull()
})
test('ответ: только цена и день, банк спрашиваем не чаще раза в три часа', async () => {
  let asked = 0, now = NOON
  const handle = prices(async () => { asked++; return new Response(good) }, () => now)
  const r = await handle(ask())
  expect([r.status, await r.json()]).toEqual([200, {gold: 53_479.78, date: '2026-12-24'}])
  expect(r.headers.get('cache-control')).toContain('s-maxage')
  await handle(ask()); now += 2 * HOUR; await handle(ask())
  expect(asked).toBe(1)
  now += 2 * HOUR; await handle(ask())
  expect(asked).toBe(2)
  expect((await handle(ask('POST'))).status).toBe(405)
})
test('несколько человек пришли сразу: к банку уходит один запрос', async () => {
  let asked = 0
  const handle = prices(async () => { asked++; await new Promise(r => setTimeout(r, 5)); return new Response(good) }, () => NOON)
  expect((await Promise.all([1, 2, 3].map(() => handle(ask())))).map(r => r.status)).toEqual([200, 200, 200])
  expect(asked).toBe(1)
})
test('банк молчит: отдаём последнюю известную цену, а если её нет, честный отказ, и не стучимся каждую секунду', async () => {
  let asked = 0, now = NOON, up = false
  const handle = prices(async () => { asked++; if (!up) throw new Error('нет связи'); return new Response(good) }, () => now)
  const first = await handle(ask())
  expect([first.status, first.headers.get('cache-control')]).toEqual([502, 'no-store'])
  await handle(ask())
  expect(asked).toBe(1)
  up = true; now += HOUR
  expect((await handle(ask())).status).toBe(200)
  up = false; now += 4 * HOUR
  expect(await (await handle(ask())).json()).toEqual({gold: 53_479.78, date: '2026-12-24'})
})
