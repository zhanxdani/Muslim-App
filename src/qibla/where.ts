/** Кааба: градусы северной широты и восточной долготы. */
export const KAABA = [21.4225, 39.8262] as const
const EARTH = 6371.0088, RAD = Math.PI / 180
const sin = (d: number) => Math.sin(d * RAD), cos = (d: number) => Math.cos(d * RAD)
export const round360 = (d: number) => ((d % 360) + 360) % 360

/** Градус от севера по часовой стрелке и расстояние по кратчайшей дороге, по дуге большого круга. */
function road(aLat: number, aLng: number, bLat: number, bLng: number) {
  const d = bLng - aLng, east = sin(d) * cos(bLat), north = cos(aLat) * sin(bLat) - sin(aLat) * cos(bLat) * cos(d)
  return {bearing: round360(Math.atan2(east, north) / RAD), km: EARTH * Math.atan2(Math.hypot(east, north), sin(aLat) * sin(bLat) + cos(aLat) * cos(bLat) * cos(d))}
}
export const kmBetween = (aLat: number, aLng: number, bLat: number, bLng: number) => road(aLat, aLng, bLat, bLng).km
export const qiblaFrom = (lat: number, lng: number) => road(lat, lng, ...KAABA)

/** Место на карте с городом в середине: километры вправо и вниз. На такой карте прямая линия из середины и есть кратчайшая дорога, а её наклон совпадает со стороной света. */
export function onMap([aLat, aLng]: readonly [number, number], lat: number, lng: number): [x: number, y: number] {
  const {bearing, km} = road(aLat, aLng, lat, lng)
  return km < 1e-6 ? [0, 0] : [km * sin(bearing), -km * cos(bearing)]
}
/** Стороны света через 22,5 градуса, с севера по часовой стрелке. */
export const WINDS = ['n', 'nne', 'ne', 'ene', 'e', 'ese', 'se', 'sse', 's', 'ssw', 'sw', 'wsw', 'w', 'wnw', 'nw', 'nnw'] as const
export type Wind = (typeof WINDS)[number]
export const windOf = (bearing: number): Wind => WINDS[Math.round(round360(bearing) / 22.5) % 16]!
