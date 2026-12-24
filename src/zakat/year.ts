import {addDays} from '@/progress/streak'

const YEAR = 354.367, apart = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5)
let calendar: Intl.DateTimeFormat | null | undefined
/** День и месяц по лунному календарю Умм аль-Кура. null: браузер его не знает. */
function moon(date: string): {day: number; month: number} | null {
  if (calendar === undefined) {
    calendar = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {timeZone: 'UTC', day: 'numeric', month: 'numeric'})
    if (calendar.resolvedOptions().calendar !== 'islamic-umalqura') calendar = null
  }
  const parts = calendar?.formatToParts(new Date(date)), at = (type: string) => Number(parts?.find(p => p.type === type)?.value)
  return parts && at('day') && at('month') ? {day: at('day'), month: at('month')} : null
}
/** Тот же день того же лунного месяца через n лет. В коротком месяце вместо тридцатого числа двадцать девятое. */
function after(start: string, n: number): string {
  const about = addDays(start, Math.round(n * YEAR)), from = moon(start)
  if (!from) return about
  for (const day of [from.day, from.day - 1]) for (const shift of [0, -1, 1, -2, 2, -3, 3]) {
    const date = addDays(about, shift), m = moon(date)
    if (m?.day === day && m.month === from.month) return date
  }
  return about
}
/** День закята: next, ближайшая годовщина не раньше сегодняшнего дня, и last, прошлая, если она была. */
export function around(start: string, today: string): {last: string | null; next: string; days: number} {
  let n = Math.max(1, Math.floor(apart(start, today) / YEAR) - 1)
  while (after(start, n) < today) n++
  const next = after(start, n)
  return {last: n > 1 ? after(start, n - 1) : null, next, days: apart(today, next)}
}
