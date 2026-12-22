import {TIMES, type Progress, type TimeId} from '@/progress/store'

/** Времена одного дня, ЧЧ:ММ по поясу города. */
export type DayTimes = {date: string} & Record<TimeId, string>
export type NextPrayer = {id: Exclude<TimeId, 'sunrise'>; at: string; date: string; inMinutes: number}

export const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
export const toTime = (m: number) => { const k = Math.max(0, Math.min(1439, m)); return `${String(Math.floor(k / 60)).padStart(2, '0')}:${String(k % 60).padStart(2, '0')}` }

/** Часы на стене в городе. Пояс телефона не участвует. */
export function cityNow(now: Date, tz: number) {
  const iso = new Date(now.getTime() + tz * 36e5).toISOString()
  return {date: iso.slice(0, 10), time: iso.slice(11, 16)}
}
/** Ближайший намаз. Восход не намаз и пропускается. Без завтрашнего дня в days после иши вернёт null. */
export function nextPrayer(days: DayTimes[], now: Date, tz: number): NextPrayer | null {
  for (const day of days) for (const id of TIMES) {
    if (id === 'sunrise') continue
    const left = Date.parse(`${day.date}T${day[id]}:00Z`) - tz * 36e5 - now.getTime()
    if (left > 0) return {id, at: day[id], date: day.date, inMinutes: Math.ceil(left / 6e4)}
  }
  return null
}
export function applyFix(day: DayTimes, fix: Progress['fix']): DayTimes {
  const out = {...day}
  for (const id of TIMES) if (fix[id]) out[id] = toTime(toMinutes(day[id]) + fix[id])
  return out
}
