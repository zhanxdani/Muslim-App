import {kmBetween} from '@/qibla/where'
import {cityName, countryOf, HERE, listed, nearest, type City} from './cities'
import {tzAt, zoneOf} from './zone'

/** Свои места человека лежат только на устройстве: ни в записи прогресса, ни в аккаунте их нет. */
const PLACES = 'put.places'
/** Готовое расписание муфтията подходит месту, если город из него не дальше: 15 километров это минута времени. */
const SAME_TIMES = 15
/** Дальше этого соседний город уже не говорит, в какой стране и по каким часам живёт место. */
const SAME_CLOCK = 60

export function savedPlaces(): City[] {
  try { const list = JSON.parse(localStorage.getItem(PLACES) ?? '[]') as City[]; return Array.isArray(list) ? list.filter(c => Number.isInteger(c?.id) && c.id < 0 && typeof c.title === 'string' && Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng))) : [] } catch { return [] }
}
const write = (list: City[]) => { try { localStorage.setItem(PLACES, JSON.stringify(list)) } catch { /* место проживёт до закрытия вкладки */ } }
export const keepPlace = (place: City) => write([...savedPlaces().filter(c => c.id !== place.id), place])
export const dropPlace = (id: number) => write(savedPlaces().filter(c => c.id !== id))
/** Номер для нового места. −1 занят под «Моё место». */
export const nextId = () => Math.min(HERE, ...savedPlaces().map(c => c.id)) - 1

/** Числа с карты: «42.8746, 74.5698», с запятой вместо точки, с градусами и буквами. null: это не координаты. */
export function parsePoint(text: string): [lat: number, lng: number] | null {
  const s = text.trim().toUpperCase().replace(/[−–]/g, '-').replace(/(\d),(?=\d)/g, '$1.')
  const found = [...s.matchAll(/(-?)(\d{1,3}(?:\.\d+)?)\s*°?\s*([NSEWСЮВЗ])?/g)]
  if (found.length !== 2) return null
  const [lat, lng] = found.map(([, minus, n, side]) => Number(n) * (minus || (side && 'SWЮЗ'.includes(side)) ? -1 : 1)) as [number, number]
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null
}
/** По каким городам можно жить в этой точке, ближайший первым. Больше одного бывает у границы: там рядом города разных стран и с разными часами. */
export function clocksFor(lat: number, lng: number, cities: City[], now: Date): City[] {
  const near = nearest(lat, lng, cities, 400), lonely = !near[0] || near[0].km > SAME_CLOCK, seen = new Set<string>(), out: City[] = []
  for (const {city, km} of near) {
    if (out.length && (lonely ? out.length > 2 : km > SAME_CLOCK)) break
    const key = `${countryOf(city)} ${tzAt(zoneOf(city), now)}`
    if (!seen.has(key)) { seen.add(key); out.push(city) }
  }
  return out
}
/**
 * Своё место: координаты человека, а страна, часы и готовое расписание от города рядом. Три знака после точки это сто метров, точнее не нужно.
 * clock: пояс телефона. Нужен вдали от городов, когда место взято с телефона.
 */
export function placeAt(id: number, title: string, lat: number, lng: number, by: City, cities: City[], clock?: string): City {
  const near = listed(by) ? nearest(lat, lng, cities.filter(c => listed(c) && countryOf(c) === countryOf(by)), 1)[0] : undefined, far = kmBetween(lat, lng, Number(by.lat), Number(by.lng)) > SAME_CLOCK
  return {
    id, title, region: cityName(by), lat: lat.toFixed(3), lng: lng.toFixed(3), tz: by.tz, land: countryOf(by), ...((far && clock) || by.zone ? {zone: (far && clock) || by.zone} : {}),
    ...(near && near.km <= SAME_TIMES ? {near: near.city} : {}),
  }
}
/** Место с телефона. Человек переехал: остаёмся в той же стране, если она всё ещё рядом, иначе берём ближайший город. */
export function placeHere(lat: number, lng: number, cities: City[], now: Date, was?: City | null): City {
  const by = clocksFor(lat, lng, cities, now), same = was && by.find(c => countryOf(c) === countryOf(was))
  return placeAt(HERE, '', lat, lng, same ?? by[0]!, cities, Intl.DateTimeFormat().resolvedOptions().timeZone)
}
/** Где телефон. Точность до улицы не нужна, поэтому хватает вышек и сети. */
export const locate = (wait = 15_000): Promise<[lat: number, lng: number]> => new Promise((ok, no) => navigator.geolocation.getCurrentPosition(p => ok([p.coords.latitude, p.coords.longitude]), no, {timeout: wait, maximumAge: 3e5}))
/** Доступ к месту уже разрешён раньше, спрашивать не придётся. */
export const mayLocate = async () => { try { return (await navigator.permissions.query({name: 'geolocation'})).state === 'granted' } catch { return false } }
/** Переехал ли человек настолько, чтобы менялось время и кибла. */
export const moved = (was: City, lat: number, lng: number) => kmBetween(Number(was.lat), Number(was.lng), lat, lng) > 3
