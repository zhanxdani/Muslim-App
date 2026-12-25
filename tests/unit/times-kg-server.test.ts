import {readFileSync} from 'node:fs'
import {expect, test} from 'vitest'
import {RANGES, kgTimes, yearFrom} from '../../gate/times-kg'
import {parseYear} from '@/times/muftyat'

// настоящие ответы muftiyat.kg для Бишкека за 2026 год, шесть кусков по два месяца (запрос 25.12.2026)
const parts = JSON.parse(readFileSync('tests/fixtures/kg-bishkek-2026-parts.json', 'utf8')) as unknown[]
const NOW = Date.parse('2026-12-25T03:00:00Z'), ask = (q: string, method = 'GET') => new Request(`https://put.example/api/times-kg${q}`, {method})
const copy = () => structuredClone(parts) as {prayertimes: Record<string, string>[]}[]

test('год делится на шесть запросов по два месяца: больше муфтият за раз не отдаёт', () => {
  expect(RANGES(2026)).toEqual([['01-01-2026', '28-02-2026'], ['01-03-2026', '30-04-2026'], ['01-05-2026', '30-06-2026'], ['01-07-2026', '31-08-2026'], ['01-09-2026', '31-10-2026'], ['01-11-2026', '31-12-2026']])
  expect(RANGES(2028)[0]).toEqual(['01-01-2028', '29-02-2028'])
})
test('из шести ответов собирается год в том же виде, что и расписание ДУМК; магриб берётся как у муфтията, а не заход', () => {
  const rows = yearFrom(parts, 2026)!
  expect(rows).toHaveLength(365)
  expect(rows.find(r => r.Date === '2026-09-22')).toEqual({Date: '2026-09-22', fajr: '05:13', sunrise: '06:48', dhuhr: '12:55', asr: '17:12', maghrib: '19:07', isha: '20:24'})
  expect(parseYear({result: rows}, 2026)).toHaveLength(365)
})
test('неполный, чужой или испорченный ответ не принимается', () => {
  const short = copy(); short[2]!.prayertimes.pop()
  const odd = copy(); odd[4]!.prayertimes[3]!.asr = 'скоро'
  const swapped = copy(); [swapped[0], swapped[1]] = [swapped[1]!, swapped[0]!]
  for (const bad of [short, odd, swapped, parts.slice(1), [], [{}, {}, {}, {}, {}, {}]]) expect(yearFrom(bad, 2026)).toBeNull()
  expect(yearFrom(parts, 2027)).toBeNull()
})
test('ответ: расписание места на год; муфтият спрашиваем один раз, даже если пришли сразу двое', async () => {
  const asked: string[] = []
  const handle = kgTimes(async (id, from, to) => { asked.push(`${id} ${from} ${to}`); await new Promise(r => setTimeout(r, 2)); return Response.json(parts[RANGES(2026).findIndex(r => r[0] === from)]) }, () => NOW)
  const [a, b] = await Promise.all([handle(ask('?id=1&year=2026')), handle(ask('?id=1&year=2026'))])
  expect(a.status).toBe(200)
  expect(a.headers.get('cache-control')).toContain('s-maxage')
  expect(((await a.json()) as {result: object[]}).result).toHaveLength(365)
  expect(b.status).toBe(200)
  await handle(ask('?id=1&year=2026'))
  expect(asked).toHaveLength(6)
  expect(asked[3]).toBe('1 01-07-2026 31-08-2026')
})
test('чужие запросы до муфтията не доходят', async () => {
  let asked = 0
  const handle = kgTimes(async () => { asked++; return Response.json({}) }, () => NOW)
  for (const q of ['', '?id=1', '?year=2026', '?id=0&year=2026', '?id=999&year=2026', '?id=1.5&year=2026', '?id=1;drop&year=2026', '?id=1&year=2024', '?id=1&year=2029', '?id=../2&year=2026']) expect((await handle(ask(q))).status, q).toBe(400)
  expect((await handle(ask('?id=1&year=2026', 'POST'))).status).toBe(405)
  expect(asked).toBe(0)
})
test('муфтият не ответил или ответил не тем: говорим об этом и в следующий раз спрашиваем снова', async () => {
  let works = false, asked = 0
  const handle = kgTimes(async (_, from) => { asked++; return works ? Response.json(parts[RANGES(2026).findIndex(r => r[0] === from)]) : new Response('Ведутся работы', {status: 503}) }, () => NOW)
  const bad = await handle(ask('?id=1&year=2026'))
  expect([bad.status, bad.headers.get('cache-control')]).toEqual([502, 'no-store'])
  works = true
  expect((await handle(ask('?id=1&year=2026'))).status).toBe(200)
  expect(asked).toBe(12)
})
