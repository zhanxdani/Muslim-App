import {readFileSync} from 'node:fs'
import {describe, expect, test} from 'vitest'
import {calcDay, howFor, type Asr, type How} from '@/times/calc'
import {capitals, cityName, countryOf, europe, loadCities, nearest, searchCity, WORLD} from '@/times/cities'
import {applyFix, cityNow, nextPrayer, type DayTimes} from '@/times/next'
import {instant, tzAt} from '@/times/zone'
import {addDays} from '@/progress/streak'
import {TIMES} from '@/progress/store'

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
const gap = (a: string, b: string) => { const d = Math.abs(minutes(a) - minutes(b)); return Math.min(d, 1440 - d) }
type Row = [string, number, number, string, How['method'], Asr, number, string, string]
const official = (JSON.parse(readFileSync('tests/fixtures/world-official.json', 'utf8')) as {rows: Row[]}).rows

describe('пояс и летнее время', () => {
  test('число часов остаётся числом, у города мира пояс берётся на нужный день', () => {
    expect(tzAt(5, new Date())).toBe(5)
    expect(tzAt('Europe/Paris', new Date('2027-01-10T12:00Z'))).toBe(1)
    expect(tzAt('Europe/Paris', new Date('2027-07-10T12:00Z'))).toBe(2)
    expect(tzAt('Asia/Kolkata', new Date('2027-07-10T12:00Z'))).toBe(5.5)
    expect(tzAt('America/St_Johns', new Date('2027-01-10T12:00Z'))).toBe(-3.5)
  })
  test('пояс, которого старый телефон не знает, не роняет страницу', () => expect(tzAt('Europe/Nowhere', new Date('2027-01-10T12:00Z'))).toBe(0))
  test('часы города в ночь перевода стрелок', () => {
    expect(cityNow(new Date('2027-03-28T00:59Z'), 'Europe/Berlin')).toEqual({date: '2027-03-28', time: '01:59'})
    expect(cityNow(new Date('2027-03-28T01:00Z'), 'Europe/Berlin')).toEqual({date: '2027-03-28', time: '03:00'})
  })
  test('момент по часам города', () => {
    expect(new Date(instant('2027-03-28', '04:30', 'Europe/Berlin')).toISOString()).toBe('2027-03-28T02:30:00.000Z')
    expect(new Date(instant('2027-03-27', '04:30', 'Europe/Berlin')).toISOString()).toBe('2027-03-27T03:30:00.000Z')
    expect(new Date(instant('2026-12-21', '14:41', 5)).toISOString()).toBe('2026-12-21T09:41:00.000Z')
  })
})
describe('способ расчёта по странам рядом с официальными таблицами', () => {
  test.each(official)('%s %s', (...[name, lat, lng, zone, method, asr, max, date, times]) => {
    const day = calcDay(lat, lng, zone, date, {method, asr})
    times.split(' ').forEach((t, i) => expect(gap(day[TIMES[i]!], t), `${name} ${date} ${TIMES[i]}: ${day[TIMES[i]!]} и ${t}`).toBeLessThanOrEqual(name === 'Лондон' && TIMES[i] === 'isha' ? 30 : max)) // летом в Лондоне ишу ставят раньше расчёта
  })
  test('в рамадан иша в Саудовской Аравии через два часа после магриба', () => {
    const d = (date: string) => { const x = calcDay(21.4266, 39.8256, 'Asia/Riyadh', date, {method: 'sa', asr: 'other'}); return minutes(x.isha) - minutes(x.maghrib) }
    expect(d('2027-02-20')).toBe(120)
    expect(d('2027-03-20')).toBe(90)
  })
  test('по городу: у каждой страны свой способ, у остальных Всемирная исламская лига', async () => {
    const cities = await loadCities(), how = (q: string) => howFor(searchCity(q, cities)[0]!, 'auto', 'hanafi').method
    expect(['Москва', 'Стамбул', 'Мекка', 'Лондон', 'Париж', 'Ташкент', 'Берлин', 'Рим', 'Бишкек', 'Алматы'].map(how)).toEqual(['ru', 'tr', 'sa', 'mid', 'mid', 'mid', 'mwl', 'mwl', 'kg', 'kz'])
  })
})
describe('города мира', () => {
  test('столицы Европы на месте, по-русски, у каждой пояс и страна', async () => {
    const list = capitals(await loadCities()), names = list.map(cityName)
    expect(list.length).toBeGreaterThanOrEqual(45)
    for (const c of ['Рим', 'Париж', 'Вена', 'Берлин', 'Лондон', 'Мадрид', 'Лиссабон', 'Прага', 'Варшава', 'Стокгольм', 'Осло', 'Копенгаген', 'Хельсинки', 'Афины', 'София', 'Бухарест', 'Будапешт', 'Белград', 'Сараево', 'Приштина', 'Скопье', 'Тирана', 'Подгорица', 'Любляна', 'Загреб', 'Братислава', 'Берн', 'Брюссель', 'Амстердам', 'Люксембург', 'Дублин', 'Рейкьявик', 'Таллин', 'Рига', 'Вильнюс', 'Минск', 'Киев', 'Кишинёв', 'Москва', 'Никосия', 'Валлетта', 'Монако', 'Сан-Марино', 'Ватикан', 'Вадуц', 'Андорра-ла-Велья']) expect(names).toContain(c)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'ru')))
    for (const c of list) { expect(c.zone, c.title).toMatch(/^[A-Z]/); expect(c.region, c.title).toMatch(/^[А-ЯЁ]/) }
  })
  test('главные города Европы стоят сразу', async () => {
    expect(europe(await loadCities()).map(cityName)).toEqual(['Москва', 'Стамбул', 'Лондон', 'Париж', 'Берлин', 'Рим', 'Мадрид', 'Варшава', 'Вена', 'Амстердам', 'Брюссель', 'Стокгольм'])
  })
  test('номера не пересекаются, пояса все настоящие', async () => {
    const cities = await loadCities()
    expect(new Set(cities.map(c => c.id)).size).toBe(cities.length)
    const world = cities.filter(c => c.id > WORLD)
    expect(world.length).toBeGreaterThan(5500)
    for (const z of new Set(world.map(c => c.zone!))) expect(() => new Intl.DateTimeFormat('en', {timeZone: z}), z).not.toThrow()
    for (const c of world) { expect(Math.abs(Number(c.lat))).toBeLessThan(85); expect(c.title.length).toBeGreaterThan(1) }
  })
  test('город находится по-русски, латиницей, без значков и с опечаткой', async () => {
    const cities = await loadCities(), first = (q: string) => { const c = searchCity(q, cities)[0]; return c && cityName(c) }
    expect(['münchen', 'Munich', 'мюнхен'].map(first)).toEqual([undefined, 'Мюнхен', 'Мюнхен'].map(v => v ?? 'Мюнхен'))
    expect(['рим', 'париж', 'Koln', 'Malmo', 'лодзь', 'Питер', 'Стамбул', 'Istanbul', 'San Francisco', 'Мекка'].map(first)).toEqual(['Рим', 'Париж', 'Кёльн', 'Мальмё', 'Лодзь', 'Санкт-Петербург', 'Стамбул', 'Стамбул', 'Сан-Франциско', 'Мекка'])
    expect(first('Страсбурк')).toBe('Страсбург')
    expect(first('Екатеринбрг')).toBe('Екатеринбург')
  })
  test('свои города важнее одноимённых чужих', async () => {
    const cities = await loadCities()
    expect(countryOf(searchCity('Талас', cities)[0]!)).toBe('kg')
    expect(countryOf(searchCity('Ош', cities)[0]!)).toBe('kg')
  })
  test('ближайшие города к месту', async () => {
    const cities = await loadCities(), near = nearest(42.882, 74.582, cities, 5)
    expect(cityName(near[0]!.city)).toBe('Бишкек')
    expect(near[0]!.km).toBeLessThan(3)
    expect(near.map(n => n.km)).toEqual(near.map(n => n.km).sort((a, b) => a - b))
  })
})
describe('времена, которые переходят за полночь', () => {
  const how = {method: 'mwl', asr: 'hanafi'} as const
  const at = (day: (d: string) => DayTimes, iso: string, zone: string) => { const now = new Date(iso), {date} = cityNow(now, zone); return nextPrayer([day(addDays(date, -1)), day(date), day(addDays(date, 1))], now, zone)! }
  test('Осло летом: после полуночи иша ещё впереди, потом идёт фаджр', () => {
    const day = (d: string) => calcDay(59.913, 10.746, 'Europe/Oslo', d, how), june = day('2027-06-20')
    expect(june.isha < june.fajr).toBe(true)
    expect(at(day, '2027-06-20T21:30Z', 'Europe/Oslo')).toMatchObject({id: 'isha', date: '2027-06-20'})
    expect(at(day, '2027-06-20T22:05Z', 'Europe/Oslo')).toMatchObject({id: 'isha', date: '2027-06-20', at: june.isha})
    expect(at(day, '2027-06-20T23:20Z', 'Europe/Oslo').id).toBe('fajr')
  })
  test('Рейкьявик: магриб после полуночи', () => {
    const day = (d: string) => calcDay(64.135, -21.895, 'Atlantic/Reykjavik', d, how), june = day('2027-06-21')
    expect(june.maghrib < '01:00').toBe(true)
    expect(at(day, '2027-06-21T23:30Z', 'Atlantic/Reykjavik')).toMatchObject({id: 'maghrib', date: '2027-06-21'})
  })
  test('за полярным кругом времена есть круглый год и идут по порядку', () => {
    for (const [lat, lng, zone] of [[69.649, 18.955, 'Europe/Oslo'], [68.97, 33.08, 'Europe/Moscow'], [67.64, 53, 'Europe/Moscow'], [78.22, 15.65, 'Europe/Oslo'], [69.35, 88.2, 'Asia/Krasnoyarsk']] as const) for (let d = '2027-01-01'; d < '2028-01-01'; d = addDays(d, 7)) {
      const day = calcDay(lat, lng, zone, d, how)
      for (const id of TIMES) expect(day[id], `${d} ${id}`).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/)
      const now = new Date(instant(d, day.dhuhr, zone) + 1000)
      expect(nextPrayer([day], now, zone)?.id).toBe('asr')
    }
  })
  test('поправка у полуночи не упирается в край суток', () => {
    const d: DayTimes = {date: '2027-06-01', fajr: '02:10', sunrise: '04:10', dhuhr: '13:10', asr: '18:40', maghrib: '22:00', isha: '23:58'}
    expect(applyFix(d, {isha: 5}).isha).toBe('00:03')
    expect(nextPrayer([applyFix(d, {isha: 5})], new Date('2027-06-01T23:59Z'), 0)).toMatchObject({id: 'isha', inMinutes: 4})
  })
  test('день перевода стрелок: до намаза столько, сколько пройдёт на самом деле', () => {
    const day = (d: string) => calcDay(52.524, 13.411, 'Europe/Berlin', d, how)
    const n = at(day, '2027-03-27T22:00Z', 'Europe/Berlin'), {date, time} = cityNow(new Date(Date.parse('2027-03-27T22:00Z') + n.inMinutes * 6e4), 'Europe/Berlin')
    expect([n.id, n.date, n.at]).toEqual(['fajr', date, time])
  })
})
