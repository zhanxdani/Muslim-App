import {addDays} from '@/progress/streak'
import {cityNow, momentOf, type DayTimes} from '@/times/next'
import type {Zone} from '@/times/zone'
import {between, feast, type Month} from './dates'

/** n: какой по счёту день поста идёт или наступит утром. at: ифтар днём, конец сухура ночью. */
export type FastNow = {kind: 'before'; days: number} | {kind: 'day' | 'night'; n: number; at: string; inMinutes: number} | {kind: 'feast'} | {kind: 'over'}

/** Города нет, значит нет и заката: известен только день по телефону. */
export function fastDay(m: Month, date: string): {kind: 'before'; days: number} | {kind: 'in'; n: number} | {kind: 'feast'} | {kind: 'over'} {
  if (date < m.first) return {kind: 'before', days: between(date, m.first)}
  if (date <= m.last) return {kind: 'in', n: between(m.first, date) + 1}
  return {kind: date <= feast(m) ? 'feast' : 'over'}
}
/** Пост идёт от фаджра до магриба. Сутки у мусульман начинаются с заката, поэтому ночь после ифтара относится к следующему дню. */
export function fastNow(m: Month, day: (date: string) => DayTimes, now: Date, zone: Zone): FastNow {
  const left = (d: string, id: 'fajr' | 'maghrib') => Math.ceil((momentOf(day(d), id, zone) - now.getTime()) / 6e4)
  const {date: here} = cityNow(now, zone), before = addDays(here, -1)
  // летом на севере закат бывает после полуночи: вчерашний пост ещё идёт
  const date = left(before, 'maghrib') > 0 ? before : here, own = left(date, 'maghrib') <= 0 ? addDays(date, 1) : date, night = left(own, 'fajr') > 0
  if (own < m.first) return {kind: 'before', days: between(date, m.first)}
  if (own > m.last) return date <= feast(m) ? {kind: 'feast'} : {kind: 'over'}
  const id = night ? 'fajr' : 'maghrib'
  return {kind: night ? 'night' : 'day', n: between(m.first, own) + 1, at: day(own)[id], inMinutes: left(own, id)}
}
