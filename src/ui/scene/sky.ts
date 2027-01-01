import type {DayTimes} from '@/times/next'
import {minuteOf, toMinutes} from '@/times/next'

/** Небо в приложении такое же, как за окном. Между восходом и асром день, после магриба закат, после иши ночь. */
export const SKIES = ['fajr', 'day', 'asr', 'maghrib', 'isha'] as const
export type Sky = (typeof SKIES)[number]
export const PRAYER_SKY = {fajr: 'fajr', dhuhr: 'day', asr: 'asr', maghrib: 'maghrib', isha: 'isha', witr: 'isha'} as const satisfies Record<string, Sky>
/** Когда начинаются фаджр, восход, аср, магриб и иша, в минутах от полуночи. */
export type Marks = [fajr: number, sunrise: number, asr: number, maghrib: number, isha: number]
export const SKY_KEY = 'put.sky'
/** Пока город не выбран. */
export const USUAL: Marks = [300, 420, 930, 1110, 1200]

export function skyAt(minute: number, [fajr, sunrise, asr, maghrib, isha]: Marks): Sky {
  if (isha > maghrib ? minute >= isha || minute < fajr : minute >= isha && minute < fajr) return 'isha'
  return minute < sunrise && minute >= fajr ? 'fajr' : minute < asr && minute >= sunrise ? 'day' : minute < maghrib && minute >= asr ? 'asr' : 'maghrib'
}
/** Закат после полуночи (лето на севере): для неба он в конце этих суток. */
export const marksOf = (d: DayTimes): Marks => [toMinutes(d.fajr), toMinutes(d.sunrise), toMinutes(d.asr), Math.min(1439, minuteOf(d, 'maghrib')), toMinutes(d.isha)]

type Saved = {tz: number; marks: Marks}
function saved(): Saved | null {
  try { const s = JSON.parse(localStorage.getItem(SKY_KEY) ?? 'null') as Saved | null; return s && s.marks.length === 5 && s.marks.every(Number.isFinite) && Number.isFinite(s.tz) ? s : null } catch { return null }
}
/** Который час в городе. Часы городские: телефон может быть в другом поясе. */
export function clockNow(now = new Date(), s = saved()): {minute: number; marks: Marks} {
  if (!s) return {minute: now.getHours() * 60 + now.getMinutes(), marks: USUAL}
  return {minute: (((now.getUTCHours() * 60 + now.getUTCMinutes() + s.tz * 60) % 1440) + 1440) % 1440, marks: s.marks}
}
/** Небо на сейчас. */
export function skyNow(now = new Date(), s = saved()): Sky { const {minute, marks} = clockNow(now, s); return skyAt(minute, marks) }
export function rememberSky(day: DayTimes, tz: number) { try { localStorage.setItem(SKY_KEY, JSON.stringify({tz, marks: marksOf(day)} satisfies Saved)) } catch { /* небо пойдёт по обычным часам */ } }
export function paintSky() { document.documentElement.dataset.sky = skyNow() }
