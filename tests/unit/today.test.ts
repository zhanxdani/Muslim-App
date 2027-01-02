import {expect, test} from 'vitest'
import {emptyProgress, type Progress} from '@/progress/store'
import {addDays} from '@/progress/streak'
import {articleOfDay, planOf, windowsOf} from '@/today/plan'
import type {DayTimes} from '@/times/next'

const day = '2027-01-02', was = addDays(day, -1)
const lessons = [{id: 'intro-01', stage: 'intro' as const}, {id: 'intro-02', stage: 'intro' as const}]
const suras = [{id: '112', name: 'Аль-Ихляс', of: 4, href: '/koran/naizust/112/'}, {id: '108', name: 'Аль-Кавсар', of: 3, href: '/koran/naizust/108/'}]
const words = [{id: 'sana', name: 'Сана', of: 2, href: '/namaz/naizust/sana/'}]
const plan = (p: Partial<Progress>) => planOf({lessons, suras, words}, {...emptyProgress, ...p}, day)

test('новичок: только урок, повторять ещё нечего', () => {
  expect(plan({})).toEqual({next: lessons[0], lessons: 0, suras: [], words: [], review: null, enough: false})
})
test('урок пройден сегодня: на сегодня достаточно, следующий остаётся по желанию, вопросы вернутся завтра', () => {
  expect(plan({done: {'intro-01': day}})).toMatchObject({next: lessons[1], lessons: 1, review: null, enough: true})
  expect(plan({done: {'intro-01': was}})).toMatchObject({next: lessons[1], lessons: 0, review: {weak: 0}, enough: false})
})
test('достаточно тогда, когда выполнена цель дня, которую человек выбрал сам', () => {
  expect(plan({goal: 20, done: {'intro-01': day}}).enough).toBe(false)
  expect(plan({goal: 20, done: {'intro-01': day, 'intro-02': day}}).enough).toBe(true)
  expect(plan({done: {'intro-01': was}, reviews: {[day]: 1}}).enough).toBe(true)
})
test('повторение сегодня уже было: больше не зовём', () => {
  expect(plan({done: {'intro-01': was}, reviews: {[day]: 1}}).review).toBeNull()
  expect(plan({done: {'intro-01': was}, reviews: {[was]: 1}}).review).toEqual({weak: 0})
})
test('вопросы с ошибкой зовут повторить и в тот же день', () => {
  expect(plan({done: {'intro-01': day}, weak: ['intro-01/q1', 'intro-01/q3']}).review).toEqual({weak: 2})
})
test('выученное приходит в свой день, и до этого дня экран о нём молчит', () => {
  const learn = {112: {n: 4, step: 0, day: was}, 108: {n: 3, step: 1, day: was}, sana: {n: 2, step: 0, day: was}}
  expect(plan({learn})).toMatchObject({suras: [suras[0]], words, enough: false})
  // урок пройден, но сура ждёт
  expect(plan({learn, done: {'intro-01': day}}).enough).toBe(false)
  expect(plan({learn: {112: {n: 2, step: 0, day: was}}})).toMatchObject({suras: [], words: []})
})
test('все уроки пройдены раньше: урока нет, день от этого не становится незаконченным', () => {
  const done = {'intro-01': was, 'intro-02': was}
  expect(plan({done})).toMatchObject({next: null, lessons: 0, enough: false})
  expect(plan({done, reviews: {[day]: 1}})).toMatchObject({next: null, enough: true})
})
test('статья дня: весь день одна, завтра другая, за круг показаны все', () => {
  const list = Array.from({length: 46}, (_, i) => ({id: `a${i}`})), at = (n: number) => articleOfDay(list, addDays(day, n))!.id
  expect(at(0)).toBe(at(0))
  expect(new Set(Array.from({length: 46}, (_, n) => at(n))).size).toBe(46)
  // соседние в списке статьи об одном и том же: подряд они не идут
  for (let n = 0; n < 46; n++) expect(Math.abs(Number(at(n).slice(1)) - Number(at(n + 1).slice(1)))).toBeGreaterThan(3)
  expect(articleOfDay([], day)).toBeNull()
  for (const n of [1, 2, 3, 4, 7]) expect(new Set(Array.from({length: n}, (_, i) => articleOfDay(list.slice(0, n), addDays(day, i))!.id)).size).toBe(n)
})
const times: DayTimes = {date: day, fajr: '06:50', sunrise: '08:32', dhuhr: '13:05', asr: '15:59', maghrib: '17:46', isha: '19:09'}
const at = (hm: string, next: {id: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'; date: string}) => windowsOf(times, new Date(`${day}T${hm}:00+06:00`), 6, next).map(w => w.state)
test('пять окон: что наступило, что следующее, что впереди', () => {
  expect(at('14:29', {id: 'asr', date: day})).toEqual(['came', 'came', 'next', 'later', 'later'])
  expect(at('05:00', {id: 'fajr', date: day})).toEqual(['next', 'later', 'later', 'later', 'later'])
  // после иши следующий фаджр уже завтрашний: сегодняшние окна наступили все
  expect(at('21:00', {id: 'fajr', date: addDays(day, 1)})).toEqual(['came', 'came', 'came', 'came', 'came'])
  expect(at('13:05', {id: 'asr', date: day})[1]).toBe('came')
})
test('лето на севере: иша после полуночи, окно её дня ещё впереди', () => {
  const north = {...times, isha: '00:40'}
  expect(windowsOf(north, new Date(`${day}T23:50:00+06:00`), 6, {id: 'isha', date: day}).map(w => w.state)).toEqual(['came', 'came', 'came', 'came', 'next'])
})
