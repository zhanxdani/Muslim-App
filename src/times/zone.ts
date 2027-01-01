/** Пояс: часы от Гринвича (Кыргызстан и Казахстан, стрелки там не переводят) или имя пояса, по которому известно и летнее время. */
export type Zone = number | string
export const zoneOf = (c: {tz: number; zone?: string}): Zone => c.zone ?? c.tz

const clocks = new Map<string, Intl.DateTimeFormat | null>()
function clockOf(zone: string) {
  let clock = clocks.get(zone)
  if (clock === undefined) {
    try { clock = new Intl.DateTimeFormat('en-US', {timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric'}) } catch { clock = null } // пояса нет в старом телефоне
    clocks.set(zone, clock)
  }
  return clock
}
/** Сколько часов прибавить ко времени по Гринвичу в эту минуту. */
export function tzAt(zone: Zone, at: Date): number {
  if (typeof zone === 'number') return zone
  const clock = clockOf(zone)
  if (!clock) return 0
  const p: Record<string, number> = {}
  for (const {type, value} of clock.formatToParts(at)) p[type] = Number(value)
  return (Date.UTC(p.year!, p.month! - 1, p.day, p.hour, p.minute) - Math.floor(at.getTime() / 6e4) * 6e4) / 36e5
}
/** Миг, когда часы города показывают время time в день date. Второй шаг нужен в день перевода стрелок. */
export function instant(date: string, time: string, zone: Zone): number {
  const wall = Date.parse(`${date}T${time}:00Z`), first = wall - tzAt(zone, new Date(wall)) * 36e5
  return wall - tzAt(zone, new Date(first)) * 36e5
}
