import {KAABA, onMap, qiblaFrom} from './where'

/** Берега всего мира: Natural Earth 1:50m, общественное достояние, упрощено до 14 км (scripts/land.ts). Загружается отдельно: карта стоит внизу страницы. */
export type Coast = readonly (readonly [lat: number, lng: number])[]
let all: Promise<Coast[]> | null = null
export const loadLand = () => (all ??= import('@/data/land.json').then(m => (m.default as number[][]).map(r => {
  const ring: [number, number][] = []
  for (let i = 0, lat = 0, lng = 0; i < r.length; i += 2) ring.push([(lat += r[i]!) / 10, (lng += r[i + 1]!) / 10])
  return ring
}), e => { all = null; throw e }))

/** Лежит ли точка внутри берега. */
export function inside(lat: number, lng: number, ring: Coast) {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ay, ax] = ring[i]!, [by, bx] = ring[j]!
    if (ay > lat !== by > lat && lng < ((bx - ax) * (lat - ay)) / (by - ay) + ax) hit = !hit
  }
  return hit
}
/** Половина обхода Земли: дальше точки напротив города на карте ничего нет. */
const EDGE = 20015
/** Сколько единиц рисунка от города до Мекки. Масштаб свой для каждого города, поэтому надписи везде одного размера. */
const LONG = 420
/** Круги на карте: через сколько километров. */
export const stepOf = (km: number) => [2000, 1000, 500, 100, 50].find(s => km > s * 3) ?? 10
/** Размер карты: километров в одной единице рисунка, место Мекки, круги. */
export function frame(lat: number, lng: number) {
  const {km} = qiblaFrom(lat, lng), scale = Math.max(km, 30) / LONG, [x, y] = onMap([lat, lng], ...KAABA), step = stepOf(km)
  return {scale, step, x: Math.round(x / scale), y: Math.round(y / scale), rings: Array.from({length: Math.ceil(km / step) + 2}, (_, i) => Math.round((i + 1) * step / scale)).filter(r => r * scale < EDGE)}
}
/** Суша одной линией для рисунка. Берег, внутри которого точка напротив города, вывернут наизнанку: его закрывает край карты. */
export function soil(coasts: Coast[], lat: number, lng: number, scale: number): string {
  const spot = (a: number, b: number) => onMap([lat, lng], a, b).map(v => Math.round(v / scale)).join(' '), edge = Math.round(EDGE / scale), far = lng > 0 ? lng - 180 : lng + 180
  const turned = coasts.filter(r => inside(-lat, far, r)).length % 2 === 1
  return coasts.map(r => `M${r.map(([a, b]) => spot(a, b)).join('L')}z`).join('') + (turned ? `M${-edge} 0a${edge} ${edge} 0 1 0 ${edge * 2} 0a${edge} ${edge} 0 1 0 ${-edge * 2} 0z` : '')
}
