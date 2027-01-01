import {TIMES, type Progress, type TimeId} from '@/progress/store'
import {instant, tzAt, type Zone} from './zone'

/** Времена одного дня, ЧЧ:ММ по поясу города. */
export type DayTimes = {date: string} & Record<TimeId, string>
export type NextPrayer = {id: Exclude<TimeId, 'sunrise'>; at: string; date: string; inMinutes: number}

export const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
export const toTime = (m: number) => { const k = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(k / 60)).padStart(2, '0')}:${String(k % 60).padStart(2, '0')}` }

/** Минуты от начала дня day.date. Летом на севере магриб и иша бывают после полуночи, тогда здесь больше 1440. Фаджр и восход до полуночи дают меньше нуля. */
export function minuteOf(day: DayTimes, id: TimeId): number {
  const m = toMinutes(day[id]), noon = toMinutes(day.dhuhr), morning = id === 'fajr' || id === 'sunrise'
  return morning ? (m > noon ? m - 1440 : m) : m < noon ? m + 1440 : m
}
/** Миг, когда наступает это время. */
export const momentOf = (day: DayTimes, id: TimeId, zone: Zone) => instant(new Date(Date.parse(day.date) + Math.floor(minuteOf(day, id) / 1440) * 864e5).toISOString().slice(0, 10), day[id], zone)

/** Часы на стене в городе. Пояс телефона не участвует. */
export function cityNow(now: Date, zone: Zone) {
  const iso = new Date(now.getTime() + tzAt(zone, now) * 36e5).toISOString()
  return {date: iso.slice(0, 10), time: iso.slice(11, 16)}
}
/** Ближайший намаз. Восход не намаз и пропускается. Без завтрашнего дня в days после иши вернёт null. Вчерашний день нужен, когда его иша приходится на эту ночь. */
export function nextPrayer(days: DayTimes[], now: Date, zone: Zone): NextPrayer | null {
  for (const day of days) for (const id of TIMES) {
    if (id === 'sunrise') continue
    const left = momentOf(day, id, zone) - now.getTime()
    if (left > 0) return {id, at: day[id], date: day.date, inMinutes: Math.ceil(left / 6e4)}
  }
  return null
}
export function applyFix(day: DayTimes, fix: Progress['fix']): DayTimes {
  const out = {...day}
  for (const id of TIMES) if (fix[id]) out[id] = toTime(toMinutes(day[id]) + fix[id])
  return out
}
