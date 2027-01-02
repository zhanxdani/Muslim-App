/* Одежда фигуры: формы, из которых складываются рубаха, рукава, платье и платок в любой позе. */
import type {Sex} from '@/content/schema'
import {add, cross, dot, SIDES, sub, tips, unit, type Joints, type V} from './body'
import type {Prim, Shape} from './net'

const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
/** Всё, что дальше точки p в сторону n, срезано. */
const until = (p: V, n: V): readonly [V, number] => [n, dot(p, n)]
const smooth = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x) }

/** Рубаха до середины голени у мужчины, длинное платье у женщины. */
export function dress(j: Joints, sex: Sex): Shape {
  const man = sex === 'male', top = mix(j.shoulder.right, j.shoulder.left, 0.5), prims: Prim[] = []
  const cap = (a: V, b: V, ra: number, rb: number, k = 0, cut?: readonly [V, number]) => prims.push({a, b, ra, rb, k, ...(cut && {cut})})
  // туловище: две широкие стороны и середина
  cap(j.pelvis, j.chest, man ? 0.112 : 0.11, man ? 0.116 : 0.104)
  cap(j.chest, top, man ? 0.116 : 0.104, man ? 0.102 : 0.088, 0.06)
  for (const s of SIDES) {
    const wide = mix(top, j.shoulder[s], 0.62), waist = add(j.chest, [(s === 'left' ? 1 : -1) * (man ? 0.072 : 0.06), 0, 0])
    cap(j.hip[s], waist, man ? 0.094 : 0.098, man ? 0.1 : 0.088, 0.05)
    cap(waist, wide, man ? 0.1 : 0.088, man ? 0.088 : 0.074, 0.06)
  }
  // подол: по каждой ноге и между ногами
  const end = (s: 'right' | 'left') => (man ? mix(j.knee[s], j.ankle[s], 0.52) : j.ankle[s]), mid = mix(j.knee.right, j.knee.left, 0.5), down = unit(sub(mix(j.ankle.right, j.ankle.left, 0.5), mid))
  /** Насколько человек стоит: подол висит колоколом. */
  const stand = smooth((-down[1] - 0.55) / 0.4) * smooth((j.pelvis[1] - 0.55) / 0.25)
  for (const s of SIDES) {
    const shin = unit(sub(j.ankle[s], j.knee[s])), cut = man ? until(end(s), shin) : undefined, flare = man ? 0.098 + 0.03 * stand : 0.078 + 0.097 * stand
    cap(j.hip[s], j.knee[s], man ? 0.094 : 0.1, man ? 0.094 : 0.098 + 0.03 * stand, 0.06)
    cap(j.knee[s], man ? add(end(s), shin, 0.1) : end(s), man ? 0.094 : 0.098 + 0.03 * stand, flare, 0.06, cut)
    if (!man) { const {ball, toe} = tips(j); cap(j.ankle[s], ball[s], flare, 0.066 + 0.064 * stand, 0.05); cap(ball[s], toe[s], 0.066 + 0.064 * stand, 0.05 + 0.06 * stand, 0.04) }
  }
  const low = mix(end('right'), end('left'), 0.5)
  // стоя ткань падает от груди прямо вниз, не облегая пояс
  const tall = stand * smooth((j.up[1] - 0.45) / 0.5)
  if (tall > 0.01) for (const s of SIDES) {
    const m = s === 'left' ? 1 : -1, a = add(j.chest, [m * (man ? 0.072 : 0.06), 0, 0]), b = mix(add(j.pelvis, [m * 0.08, 0, 0]), j.knee[s], 0.75), k = 0.55 + 0.45 * tall
    cap(a, b, (man ? 0.103 : 0.09) * k, (man ? 0.118 : 0.126) * k, 0.07)
  }
  cap(j.pelvis, mid, 0.1, man ? 0.085 : 0.1 + 0.03 * stand, 0.06)
  if (stand > 0.01) cap(mid, man ? add(low, down, 0.1) : low, man ? 0.085 : 0.13, man ? 0.1 : 0.18 * stand + 0.06, 0.06, man ? until(low, down) : undefined)
  // на полу и в поклоне ткань лежит свободно: от бедра до бедра и от поясницы до пят она одна, ноги под ней не обрисованы
  const seat = mix(j.hip.right, j.hip.left, 0.5), wide = man ? 0.096 : 0.104
  cap(j.hip.right, j.hip.left, wide, wide, 0.05)
  if (stand < 0.99) {
    const r = (man ? 0.096 : 0.112) * (1 - stand)
    cap(seat, mid, r, r, 0.06)
    cap(mid, man ? add(low, down, 0.1) : low, r, man ? r : 0.1 * (1 - stand), 0.06, man ? until(low, down) : undefined)
    if (!man) { const {ball} = tips(j); cap(seat, low, r, 0.09 * (1 - stand), 0.08); cap(low, mix(ball.right, ball.left, 0.5), 0.09 * (1 - stand), 0.07 * (1 - stand), 0.05) }
  }
  // рукава до запястья
  for (const s of SIDES) {
    const way = unit(sub(j.wrist[s], j.elbow[s]))
    cap(j.shoulder[s], j.elbow[s], man ? 0.068 : 0.066, 0.056, 0.03)
    cap(j.elbow[s], add(j.wrist[s], way, 0.06), 0.056, man ? 0.052 : 0.056, 0.02, until(add(j.wrist[s], way, -0.012), way))
  }
  // складки внизу, когда ткань висит
  const cx = j.pelvis[0], cz = mix(j.pelvis, low, 0.5)[2], waist = j.pelvis[1] - 0.05, n = man ? 9 : 11, deep = (man ? 0.0075 : 0.012) * stand
  const fold = stand > 0.01 ? (x: number, y: number, z: number) => (y >= waist ? 0 : deep * smooth((waist - y) / 0.45) * Math.cos(n * Math.atan2(x - cx, z - cz))) : undefined
  return {prims, floor: 0.002, ...(fold && {fold})}
}

/** Платок: голова, шея, плечи и грудь закрыты, лицо открыто. Внизу он сам уходит под складки платья, поэтому край мягкий. */
export function scarf(j: Joints): Shape {
  const prims: Prim[] = [], top = mix(j.shoulder.right, j.shoulder.left, 0.5), up = j.up, front = unit([0, -up[2], up[1]]), side = unit(cross(j.crown, j.face))
  const cap = (a: V, b: V, ra: number, rb: number, k = 0) => prims.push({a, b, ra, rb, k})
  cap(add(j.head, j.crown, 0.012), add(j.head, j.crown, -0.03), 0.143, 0.14)
  cap(add(add(j.head, j.crown, -0.05), j.face, -0.025), j.neck, 0.12, 0.1, 0.05)
  cap(j.neck, add(add(top, up, -0.1), front, 0.022), 0.1, 0.104, 0.06)
  cap(j.neck, add(add(top, up, -0.08), front, -0.014), 0.1, 0.1, 0.06)
  for (const s of SIDES) {
    const on = mix(top, j.shoulder[s], 0.98), fall = mix(on, j.elbow[s], 0.3), chest = add(add(mix(top, on, 0.62), up, -0.1), front, 0.012)
    cap(j.neck, on, 0.09, 0.08, 0.07)
    cap(on, fall, 0.08, 0.074, 0.05)
    cap(on, chest, 0.084, 0.088, 0.07)
  }
  return {prims, floor: 0.004, holes: [{at: add(add(j.head, j.face, 0.135), j.crown, -0.012), axes: [side, j.crown, j.face], size: [0.088, 0.108, 0.1]}]}
}
