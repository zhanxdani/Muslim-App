import {readFileSync} from 'node:fs'
import {expect, test} from 'vitest'
import {MONTHS, monthDays, monthFor, type Month} from '@/ramadan/dates'
import {moonAge, moonPath} from '@/ramadan/moon'
import {fastDay, fastNow} from '@/ramadan/now'
import {parseYear} from '@/times/muftyat'

const json = (f: string) => JSON.parse(readFileSync(`tests/fixtures/${f}.json`, 'utf8')) as never
const almaty = [2026, 2027].flatMap(y => parseYear(json(`almaty-${y}`), y)), day = (d: string) => almaty.find(x => x.date === d)!
const m: Month = {first: '2027-02-08', last: '2027-03-08', kadyr: '2027-03-05', source: {kg: 'https://24.kg/', kz: 'https://www.muftyat.kz/'}}
/** Часы Алматы, UTC+5. */
const at = (when: string) => fastNow(m, day, new Date(`${when}:00+05:00`), 5)

test('сухур и ифтар берутся из тех же полей, что в печатной таблице муфтията', () => {
  const print = json('ramadan-astana-2026') as {first: string; days: [string, string][]}, table = parseYear(json('astana-2026'), 2026)
  const from = table.findIndex(d => d.date === print.first)
  expect(print.days).toHaveLength(29)
  expect(table.slice(from, from + 29).map(d => [d.fajr, d.maghrib])).toEqual(print.days)
})
test('месяц идёт 29 или 30 дней, ночь Кадыр в нём, источник на сайте', () => {
  for (const x of MONTHS) {
    const days = monthDays(x)
    expect([29, 30]).toContain(days.length)
    expect(days).toContain(x.kadyr)
    for (const url of Object.values(x.source)) expect(url).toMatch(/^https:/)
  }
  expect(monthDays(m).at(0)).toBe('2027-02-08')
  expect(monthDays(m).at(-1)).toBe('2027-03-08')
})
test('пока идёт праздник, показан этот месяц, потом следующий, а без следующего прошедший', () => {
  const later: Month = {first: '2028-01-28', last: '2028-02-25', kadyr: '2028-02-22', source: {kg: 'https://24.kg/', kz: 'https://www.muftyat.kz/'}}
  expect(monthFor('2026-12-24', [m, later])).toBe(m)
  expect(monthFor('2027-03-09', [m, later])).toBe(m)
  expect(monthFor('2027-03-10', [m, later])).toBe(later)
  expect(monthFor('2027-03-10', [m])).toBe(m)
})
test('до рамадана считаются дни, а с вечера накануне уже идёт ночь первого поста', () => {
  expect(at('2026-12-24T12:00')).toEqual({kind: 'before', days: 46})
  expect(at('2027-02-07T12:00')).toEqual({kind: 'before', days: 1})
  expect(at(`2027-02-07T${day('2027-02-07').maghrib}`)).toMatchObject({kind: 'night', n: 1, at: '05:40'})
})
test('днём отсчёт до ифтара, ночью до конца сухура', () => {
  expect(at('2027-02-08T15:00')).toEqual({kind: 'day', n: 1, at: '17:16', inMinutes: 136})
  expect(at('2027-02-08T05:39')).toEqual({kind: 'night', n: 1, at: '05:40', inMinutes: 1})
  expect(at('2027-02-08T05:40')).toMatchObject({kind: 'day', n: 1})
  expect(at('2027-02-08T17:16')).toMatchObject({kind: 'night', n: 2, at: day('2027-02-09').fajr})
  expect(at('2027-02-09T01:00')).toMatchObject({kind: 'night', n: 2})
})
test('после последнего ифтара наступает праздник, на другой день рамадан позади', () => {
  expect(at(`2027-03-08T${day('2027-03-08').maghrib}`)).toEqual({kind: 'feast'})
  expect(at('2027-03-09T23:00')).toEqual({kind: 'feast'})
  expect(at('2027-03-10T00:00')).toEqual({kind: 'over'})
})
test('луна настоящая: солнечное затмение 6 февраля 2027 года и лунное 20 февраля', () => {
  expect(Math.min(moonAge(new Date('2027-02-06T16:00Z')), 29.53 - moonAge(new Date('2027-02-06T16:00Z')))).toBeLessThan(0.8)
  expect(Math.abs(moonAge(new Date('2027-02-20T23:13Z')) - 14.77)).toBeLessThan(0.8)
})
test('растущий серп светится справа, убывающий слева, полная луна круглая', () => {
  expect(moonPath(2)).toMatch(/^M0-10A10 10 0 0 1 0 10A[\d.]+ 10 0 0 0 0-10z$/)
  expect(moonPath(11)).toMatch(/^M0-10A10 10 0 0 1 0 10A[\d.]+ 10 0 0 1 0-10z$/)
  expect(moonPath(27)).toMatch(/^M0-10A10 10 0 0 0 0 10A[\d.]+ 10 0 0 1 0-10z$/)
  expect(moonPath(29.530588 / 2)).toMatch(/A10 10 0 0 1 0-10z$/)
})
test('без города известен только день', () => {
  expect(['2026-12-24', '2027-02-08', '2027-03-08', '2027-03-09', '2027-03-10'].map(d => fastDay(m, d))).toEqual([{kind: 'before', days: 46}, {kind: 'in', n: 1}, {kind: 'in', n: 29}, {kind: 'feast'}, {kind: 'over'}])
})
