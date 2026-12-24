import {addDays} from '@/progress/streak'
import {cityNow, type DayTimes} from '@/times/next'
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
export function fastNow(m: Month, day: (date: string) => DayTimes, now: Date, tz: number): FastNow {
  const {date} = cityNow(now, tz), left = (d: string, at: string) => Math.ceil((Date.parse(`${d}T${at}:00Z`) - tz * 36e5 - now.getTime()) / 6e4)
  const {fajr, maghrib} = day(date), night = left(date, maghrib) <= 0 ? addDays(date, 1) : left(date, fajr) > 0 ? date : null
  const own = night ?? date
  if (own < m.first) return {kind: 'before', days: between(date, m.first)}
  if (own > m.last) return date <= feast(m) ? {kind: 'feast'} : {kind: 'over'}
  const n = between(m.first, own) + 1, at = night ? day(night).fajr : maghrib
  return {kind: night ? 'night' : 'day', n, at, inMinutes: left(own, at)}
}
