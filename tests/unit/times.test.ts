import {readFileSync} from 'node:fs'
import {expect, test} from 'vitest'
import {calcDay} from '@/times/calc'
import {cityName, loadCities, searchCity} from '@/times/cities'
import {parseYear} from '@/times/muftyat'
import {nextPrayer, applyFix, cityNow, type DayTimes} from '@/times/next'

const table = (y: number) => parseYear(JSON.parse(readFileSync(`tests/fixtures/almaty-${y}.json`, 'utf8')), y)
const minutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h! * 60 + m! }
const near = (a: DayTimes, b: Partial<DayTimes>, max: number) => {
  for (const [k, v] of Object.entries(b)) if (k !== 'date') expect(Math.abs(minutes(a[k as keyof DayTimes]) - minutes(v)), `${a.date} ${k}: ${a[k as keyof DayTimes]} и ${v}`).toBeLessThanOrEqual(max)
}
const d21: DayTimes = {date: '2026-12-21', fajr: '05:55', sunrise: '07:18', dhuhr: '11:53', asr: '14:41', maghrib: '16:23', isha: '17:46'}

test('таблица ДУМК читается как есть', () => {
  expect(table(2026)).toHaveLength(365)
  expect(table(2026).find(d => d.date === '2026-12-21')).toEqual(d21)
})
test('неполный или чужой ответ службы не принимается', () => {
  const good = JSON.parse(readFileSync('tests/fixtures/almaty-2026.json', 'utf8')) as {result: object[]}
  expect(() => parseYear({result: good.result.slice(1)}, 2026)).toThrow()
  expect(() => parseYear({result: good.result.map((d, i) => (i === 100 ? {...d, asr: '--:--'} : d))}, 2026)).toThrow()
  expect(() => parseYear(good, 2027)).toThrow()
  expect(() => parseYear({detail: 'Not found.'}, 2026)).toThrow()
})
test('следующий намаз считается по времени города, пояс телефона не важен', () => {
  expect(nextPrayer([d21], new Date('2026-12-21T08:29:00Z'), 5)).toEqual({id: 'asr', at: '14:41', date: '2026-12-21', inMinutes: 72})
})
test('восход не намаз: после фаджра идёт зухр', () => {
  expect(nextPrayer([d21], new Date('2026-12-21T01:30:00Z'), 5)).toMatchObject({id: 'dhuhr'})
})
test('вечер 31 декабря после иши: фаджр берётся из нового года', () => {
  expect(nextPrayer([...table(2026), ...table(2027)], new Date('2026-12-31T18:00:00Z'), 5)).toEqual({id: 'fajr', at: '05:59', date: '2027-01-01', inMinutes: 419})
})
test('в городе уже завтра, а на телефоне ещё сегодня', () => {
  expect(cityNow(new Date('2026-12-21T20:30:00Z'), 5)).toEqual({date: '2026-12-22', time: '01:30'})
  expect(nextPrayer(table(2026), new Date('2026-12-21T20:30:00Z'), 5)).toMatchObject({id: 'fajr', date: '2026-12-22'})
})
test('секунды не показывают ноль минут раньше времени', () => {
  expect(nextPrayer([d21], new Date('2026-12-21T09:40:30Z'), 5)).toMatchObject({id: 'asr', inMinutes: 1})
})
test('поправка меняет только своё время', () => {
  expect(applyFix(d21, {asr: 2, fajr: -3})).toEqual({...d21, asr: '14:43', fajr: '05:52'})
})

const almaty = [43.238293, 76.945465, 5] as const
test('расчёт для Алматы 21 декабря рядом с официальным', () => near(calcDay(...almaty, '2026-12-21'), d21, 1))
test('расчёт для Петропавла летом: фаджр и иша не уходят на север', () => near(calcDay(54.862222, 69.140833, 5, '2026-06-20'), {fajr: '02:05', isha: '22:45'}, 1))
test('расчёт для Алматы весь год не дальше 2 минут от официального', () => {
  for (const day of table(2026)) near(calcDay(...almaty, day.date), day, 2)
})

test('город находится по-русски, по-казахски и с опечаткой в букве', async () => {
  const cities = await loadCities(), first = (q: string) => searchCity(q, cities)[0]?.title
  expect(cities).toHaveLength(5694)
  expect(first('Усть-Каменогорск')).toContain('Өскемен')
  expect(first('усть каменогорск')).toContain('Өскемен')
  expect(first('костанай')).toContain('Қостанай')
  expect(first('қостанай')).toContain('Қостанай')
  expect(first('Уральск')).toContain('Орал')
  expect(first('Караганда')).toContain('Қарағанды')
  expect(first('Туркестан')).toContain('Түркістан')
  expect(first('Алма-Ата')).toContain('Алматы')
  expect(first('кызыл орда')).toContain('Қызылорда')
  expect(first('алм')).toContain('Алматы')
  expect(first('  ')).toBeUndefined()
  expect(first('ъъъ')).toBeUndefined()
})
test('село с тем же именем не вытесняет город и его можно отличить по району', async () => {
  const found = searchCity('абай', await loadCities())
  expect(found[0]!.title).toBe('Абай қаласы')
  expect(new Set(found.map(c => c.region)).size).toBeGreaterThan(3)
  expect(found.length).toBeLessThanOrEqual(20)
})
test('координаты остаются строками, ровно как в службе', async () => {
  expect((await loadCities()).find(c => c.id === 72)).toMatchObject({lat: '43.238293', lng: '76.945465', tz: 5})
})
test('название на русском', async () => {
  const by = async (id: number) => cityName((await loadCities()).find(c => c.id === id)!)
  expect(await by(30)).toBe('Усть-Каменогорск')
  expect(await by(72)).toBe('Алматы')
  expect(await by(11256)).toBe('Шоқпар (ст.)')
})
