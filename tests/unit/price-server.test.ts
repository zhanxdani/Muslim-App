import {expect, test} from 'vitest'
import {goldFrom, prices, ratesFrom} from '../../gate/price'

const row = (date: string, price: string) => `<tr>\n<td>1</td>\n<td><span class="text-green"></span></td>\n<td>${date}</td>\n   <td>${price}</td>\n</tr>`
const page = (...rows: string[]) => `<title>Стоимость 1 грамма золота в теңге | Национальный Банк Казахстана</title><table>${rows.join('')}</table>`
const good = page(row('2026-12-24', '53 479.78'), row('2026-12-23', '53 503.49')), ask = (method = 'GET') => new Request('https://put.example/api/price', {method})
const rates = (kgs = '5.28', quant = '1') => `<rates><item><fullname>ДОЛЛАР США</fullname><title>USD</title><description>461.66</description><quant>1</quant></item><item>\n<fullname>КИРГИЗСКИЙ СОМ</fullname>\n<title>KGS</title>\n<description>${kgs}</description>\n<quant>${quant}</quant></item></rates>`
/** Банк отвечает на два вопроса: цена золота и курс сома. */
const bank = (gold: string, som: string | null = rates()) => async (url: string) => (url.includes('/gold/') ? new Response(gold) : som === null ? new Response('', {status: 503}) : new Response(som))
const NOON = Date.parse('2026-12-24T12:00:00Z'), HOUR = 3_600_000

test('цена берётся из самой свежей строки таблицы банка', () => {
  expect(goldFrom(good, NOON)).toEqual({gold: 53_479.78, date: '2026-12-24'})
  expect(goldFrom(page(row('2026-12-23', '53 503.49'), row('2026-12-24', '53&nbsp;479.78')), NOON)).toEqual({gold: 53_479.78, date: '2026-12-24'})
})
test('чужая страница, пустая таблица, нелепая цена и будущая дата не принимаются', () => {
  for (const html of ['', 'Ведутся работы', page(), good.replace('1 грамма золота', '1 унции'), page(row('2026-12-24', '0.00')), page(row('2027-02-01', '53 479.78')), page(row('2026-99-99', '53 479.78'))]) expect(goldFrom(html, NOON), html.slice(0, 60)).toBeNull()
})
test('курсы: сколько тенге стоит единица чужих денег; чужой ответ и нелепый курс не принимаются', () => {
  expect(ratesFrom(rates())).toEqual({usd: 461.66, kgs: 5.28})
  expect(ratesFrom(rates('3.84', '100').replace('KGS', 'UZS'))).toEqual({usd: 461.66, uzs: .0384})
  for (const xml of [rates('0'), rates('5.28', '0'), rates('abc')]) expect(ratesFrom(xml), xml.slice(0, 40)).toEqual({usd: 461.66})
  for (const xml of ['', 'Ведутся работы']) expect(ratesFrom(xml)).toBeNull()
})
test('курс спрашиваем на сегодняшний день по Алматы', async () => {
  const urls: string[] = [], answer = bank(good)
  await prices(async url => { urls.push(url); return answer(url) }, () => Date.parse('2026-12-24T20:30:00Z'))(ask())
  expect(urls.find(u => u.includes('get_rates'))).toMatch(/fdate=25\.12\.2026$/)
})
test('курса нет: цена золота всё равно приходит, а прежний курс не забывается', async () => {
  let now = NOON, som: string | null = null
  const handle = prices(async url => bank(good, som)(url), () => now)
  expect(await (await handle(ask())).json()).toEqual({gold: 53_479.78, date: '2026-12-24'})
  som = rates(); now += 4 * HOUR
  expect(await (await handle(ask())).json()).toEqual({gold: 53_479.78, date: '2026-12-24', rates: {usd: 461.66, kgs: 5.28}})
  som = null; now += 4 * HOUR
  expect(await (await handle(ask())).json()).toEqual({gold: 53_479.78, date: '2026-12-24', rates: {usd: 461.66, kgs: 5.28}})
})
test('ответ: только цена, день и курс, банк спрашиваем не чаще раза в три часа', async () => {
  let asked = 0, now = NOON
  const handle = prices(async url => { if (url.includes('/gold/')) asked++; return bank(good)(url) }, () => now)
  const r = await handle(ask())
  expect([r.status, await r.json()]).toEqual([200, {gold: 53_479.78, date: '2026-12-24', rates: {usd: 461.66, kgs: 5.28}}])
  expect(r.headers.get('cache-control')).toContain('s-maxage')
  await handle(ask()); now += 2 * HOUR; await handle(ask())
  expect(asked).toBe(1)
  now += 2 * HOUR; await handle(ask())
  expect(asked).toBe(2)
  expect((await handle(ask('POST'))).status).toBe(405)
})
test('несколько человек пришли сразу: к банку уходит один запрос', async () => {
  let asked = 0
  const handle = prices(async url => { if (url.includes('/gold/')) asked++; await new Promise(r => setTimeout(r, 5)); return bank(good)(url) }, () => NOON)
  expect((await Promise.all([1, 2, 3].map(() => handle(ask())))).map(r => r.status)).toEqual([200, 200, 200])
  expect(asked).toBe(1)
})
test('банк молчит: отдаём последнюю известную цену, а если её нет, честный отказ, и не стучимся каждую секунду', async () => {
  let asked = 0, now = NOON, up = false
  const handle = prices(async url => { if (url.includes('/gold/')) asked++; if (!up) throw new Error('нет связи'); return bank(good)(url) }, () => now)
  const first = await handle(ask())
  expect([first.status, first.headers.get('cache-control')]).toEqual([502, 'no-store'])
  await handle(ask())
  expect(asked).toBe(1)
  up = true; now += HOUR
  expect((await handle(ask())).status).toBe(200)
  up = false; now += 4 * HOUR
  expect(await (await handle(ask())).json()).toEqual({gold: 53_479.78, date: '2026-12-24', rates: {usd: 461.66, kgs: 5.28}})
})
