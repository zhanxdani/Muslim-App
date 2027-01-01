import {KAABA, round360} from './where'

const RAD = Math.PI / 180, DAY = 864e5
export type Sun = {azimuth: number; altitude: number}

/** Где солнце на небе: градус от севера и высота над горизонтом. Формулы NOAA, ошибка меньше 0,1°. */
export function sunAt(at: Date, lat: number, lng: number): Sun {
  const c = (at.getTime() / DAY - 10957.5) / 36525
  const mean = 280.46646 + c * (36000.76983 + c * .0003032), far = (357.52911 + c * (35999.05029 - c * .0001537)) * RAD
  const centre = Math.sin(far) * (1.914602 - c * (.004817 + c * .000014)) + Math.sin(2 * far) * (.019993 - c * .000101) + Math.sin(3 * far) * .000289
  const node = (125.04 - 1934.136 * c) * RAD, long = (mean + centre - .00569 - .00478 * Math.sin(node)) * RAD
  const tilt = (23.4392911 - c * .0130042 + .00256 * Math.cos(node)) * RAD
  const decl = Math.asin(Math.sin(tilt) * Math.sin(long)), right = Math.atan2(Math.cos(tilt) * Math.sin(long), Math.cos(long))
  const turned = (280.46061837 + 360.98564736629 * (at.getTime() / DAY - 10957.5) + c * c * .000387933 + lng) * RAD
  const hour = turned - right, y = lat * RAD
  return {
    azimuth: round360(Math.atan2(-Math.sin(hour) * Math.cos(decl), Math.sin(decl) * Math.cos(y) - Math.cos(decl) * Math.cos(hour) * Math.sin(y)) / RAD),
    altitude: Math.asin(Math.sin(y) * Math.sin(decl) + Math.cos(y) * Math.cos(decl) * Math.cos(hour)) / RAD,
  }
}
/** По чему искать сторону: по тени, по заре (у горизонта светлее всего там, где солнце) или по звезде, когда уже темно. */
export type Phase = 'sun' | 'dusk' | 'star'
export const phaseOf = (altitude: number): Phase => (altitude > 1 ? 'sun' : altitude > -8 ? 'dusk' : 'star')
/** Ниже этой высоты солнце прячут дома и горы, а тень слишком длинная. */
const LOW = 4
/** Минута суток, начатых в from, когда солнце встаёт точно в стороне bearing. null: над горизонтом оно там сегодня не бывает. На юге солнце идёт справа налево, поэтому ждём его с обеих сторон. */
export function sunMeets(bearing: number, from: Date, lat: number, lng: number): Date | null {
  const past = (ms: number) => ((sunAt(new Date(ms), lat, lng).azimuth - bearing + 540) % 360) - 180
  for (let ms = from.getTime(); ms < from.getTime() + DAY; ms += 6e5) {
    let a = ms, b = ms + 6e5
    const before = past(a) < 0
    if (before === past(b) < 0 || Math.abs(past(b) - past(a)) > 90) continue
    while (b - a > 1000) { const m = (a + b) / 2; if (past(m) < 0 === before) a = m; else b = m }
    if (sunAt(new Date(b), lat, lng).altitude >= LOW) return new Date(b)
  }
  return null
}
/** Видно ли отсюда солнце в эту минуту, когда оно над Каабой: в Америке тогда ночь. */
export const sunSeen = (at: Date, lat: number, lng: number) => sunAt(at, lat, lng).altitude >= LOW
/** Ближайшая минута, когда солнце стоит прямо над Каабой: в конце мая и в середине июля, в полдень по Мекке. */
export function sunOverKaaba(after: Date): Date {
  const height = (ms: number) => sunAt(new Date(ms), ...KAABA).altitude
  for (let year = after.getUTCFullYear(); ; year++) for (const [month, first, time] of [[4, 26, 9.3], [6, 13, 9.45]] as const) {
    let best = 0, high = 0
    for (let d = first; d < first + 5; d++) for (let m = -6; m <= 6; m++) {
      const ms = Date.UTC(year, month, d) + time * 36e5 + m * 6e4
      if (height(ms) > high) { high = height(ms); best = ms }
    }
    if (best > after.getTime()) return new Date(best)
  }
}
