const pad = (n: number) => String(n).padStart(2, '0')
/** Дата по часам телефона, ГГГГ-ММ-ДД. */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10)

/** Дни учёбы подряд. Один пропуск за любые 7 дней прощается, сегодняшний день пропуском не считается. */
export function streak(days: string[], today: string): number {
  const studied = new Set(days)
  let count = 0, sinceMiss = Infinity
  for (let day = studied.has(today) ? today : addDays(today, -1); ; day = addDays(day, -1)) {
    sinceMiss++
    if (studied.has(day)) count++
    else if (sinceMiss < 7) return count
    else sinceMiss = 0
  }
}

/** Самая длинная серия за всё время. */
export function bestStreak(days: string[]): number {
  let best = 0, count = 0, after = Infinity, last = NaN // after: сколько дней учёбы прошло с последнего пропуска
  for (const day of [...new Set(days)].sort().map(d => Date.parse(d) / 864e5)) {
    const missed = day - last - 1
    if (missed === 1) { if (after < 6) count = after; after = 0 } else if (missed > 1) count = after = 0
    count++; after++; last = day
    best = Math.max(best, count)
  }
  return best
}

/** Неделя с понедельника, в которую входит сегодня. */
export function week(days: string[], today: string): {day: string; on: boolean; today: boolean}[] {
  const monday = addDays(today, -((new Date(today).getUTCDay() + 6) % 7))
  return Array.from({length: 7}, (_, i) => addDays(monday, i)).map(day => ({day, on: days.includes(day), today: day === today}))
}
