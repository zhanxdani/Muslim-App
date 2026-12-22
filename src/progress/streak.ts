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
