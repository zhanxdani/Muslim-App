/* Скелет фигуры: где у неё какие суставы в каждой позе. Только счёт, без экрана. Метры; пол на высоте 0; человек смотрит в сторону +z, там кибла; право у него в стороне −x. */
import type {Sex} from '@/content/schema'

export type V = readonly [number, number, number]
export type Side = 'right' | 'left'
export type Two<T> = Record<Side, T>
export const SIDES = ['right', 'left'] as const
export const SEXES = ['male', 'female'] as const satisfies readonly Sex[]

export const SIZE = {thigh: 0.42, shin: 0.41, upper: 0.27, fore: 0.25, waist: 0.22, chest: 0.24, neck: 0.05, head: 0.125, hip: 0.085, hand: 0.085, thumb: 0.075, finger: 0.165, ball: 0.115, step: 0.05, toe: 0.055, footWide: 0.09, shoulder: {male: 0.175, female: 0.15}} as const

/** Высота колена, когда оно стоит на полу. */
export const KNEE = 0.066

/** Кисть: где запястье, куда смотрит локоть, куда пальцы (f) и куда ладонь (n). curl: пальцы согнуты, spread: раздвинуты. */
export type Hand = {at: V; pole: V; f: V; n: V; curl: number; spread: number}
/** Стопа: где щиколотка, где примерно колено, куда носок (f) и куда подошва (n). bend: пальцы отогнуты к голени, в четвертях оборота. */
export type Foot = {at: V; knee: V; f: V; n: V; bend: number}
/** Поза. lean: наклон поясницы и груди от вертикали, nod: наклон головы, turn: поворот головы (влево больше нуля), raise: поднят указательный палец. turns: куда голова поворачивается по очереди. point: в этой позе поднимают палец. */
export type Key = {pelvis: V; lean: readonly [number, number]; nod: number; turn: number; raise: number; hand: Two<Hand>; foot: Two<Foot>; turns?: readonly number[]; point?: boolean}
export type Joints = {
  pelvis: V; chest: V; neck: V; head: V; crown: V; face: V
  hip: Two<V>; knee: Two<V>; ankle: Two<V>; foot: Two<V>; sole: Two<V>; toes: Two<V>; bend: Two<number>
  shoulder: Two<V>; elbow: Two<V>; wrist: Two<V>; fingers: Two<V>; palm: Two<V>; thumb: Two<V>; curl: Two<number>; spread: Two<number>; raise: number
  up: V
}

export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: V): V => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
/** Направление, наклонённое вперёд от вертикали на угол a. */
export const dir = (a: number): V => [0, Math.cos(a), Math.sin(a)]
const sum = (...vs: V[]): V => vs.reduce((a, b) => add(a, b))

/** Две кости от a до b. Сустав между ними смотрит в сторону pole. Если b дальше, чем достают кости, конец останавливается раньше. */
function bones(a: V, b: V, first: number, second: number, pole: V): [V, V] {
  let way = sub(b, a), d = Math.hypot(way[0], way[1], way[2])
  const u = unit(way), most = (first + second) * 0.999, least = Math.abs(first - second) + 0.002
  d = Math.min(most, Math.max(least, d))
  way = [u[0] * d, u[1] * d, u[2] * d]
  const side = unit(add(pole, u, -dot(pole, u))), along = (first * first - second * second + d * d) / (2 * d), off = Math.sqrt(Math.max(0, first * first - along * along))
  return [add(add(a, u, along), side, off), add(a, way)]
}

/** Нога. Когда она сложена, щиколотка почти у таза, и точное место стопы заставило бы колено прыгать: там важнее колено, а стопа сдвигается на сантиметр. */
function leg(hip: V, foot: Foot): [V, V] {
  const d = Math.hypot(...sub(foot.at, hip)), t = Math.min(1, Math.max(0, (d - 0.14) / 0.2)), w = t * t * (3 - 2 * t)
  const [exact] = bones(hip, foot.at, SIZE.thigh, SIZE.shin, sub(foot.knee, add(hip, sub(foot.at, hip), 0.5))), free = add(hip, unit(sub(foot.knee, hip)), SIZE.thigh)
  let knee = add(hip, unit(sub(add(free, sub(exact, free), w), hip)), SIZE.thigh)
  // колено не уходит в пол: лежит на нём
  const low = Math.min(KNEE, foot.knee[1])
  if (knee[1] < low) { const x = knee[0] - hip[0], z = knee[2] - hip[2], k = Math.sqrt(SIZE.thigh ** 2 - (hip[1] - low) ** 2) / (Math.hypot(x, z) || 1); knee = [hip[0] + x * k, low, hip[2] + z * k] }
  return [knee, add(knee, unit(sub(foot.at, knee)), SIZE.shin)]
}

export function solve(k: Key, sex: Sex): Joints {
  const [low, high] = k.lean, chest = add(k.pelvis, dir(low), SIZE.waist), top = add(chest, dir(high), SIZE.chest), neck = add(top, dir(high), SIZE.neck)
  // шея идёт плавно от спины к голове
  const head = sum(neck, add([0, 0, 0], dir((high + k.nod) / 2), 0.06), add([0, 0, 0], dir(k.nod), 0.11)), crown = dir(k.nod), ahead = dir(k.nod + Math.PI / 2)
  // поворот головы вокруг её собственной оси
  const c = Math.cos(k.turn), s = Math.sin(k.turn), face: V = [s, ahead[1] * c, ahead[2] * c]
  const out = {} as Record<'hip' | 'knee' | 'ankle' | 'foot' | 'sole' | 'toes' | 'shoulder' | 'elbow' | 'wrist' | 'fingers' | 'palm' | 'thumb', Two<V>> & Record<'bend' | 'curl' | 'spread', Two<number>>
  for (const n of ['hip', 'knee', 'ankle', 'foot', 'sole', 'toes', 'shoulder', 'elbow', 'wrist', 'fingers', 'palm', 'thumb', 'bend', 'curl', 'spread'] as const) out[n] = {} as never
  for (const side of SIDES) {
    const m = side === 'left' ? 1 : -1, foot = k.foot[side], hand = k.hand[side]
    const hip: V = [k.pelvis[0] + m * SIZE.hip, k.pelvis[1], k.pelvis[2]], shoulder: V = [top[0] + m * SIZE.shoulder[sex], top[1], top[2]]
    const [knee, ankle] = leg(hip, foot), [elbow, wrist] = bones(shoulder, hand.at, SIZE.upper, SIZE.fore, hand.pole)
    const f = unit(foot.f), sole = unit(add(foot.n, f, -dot(foot.n, f))), a = foot.bend * Math.PI / 2
    const toes = unit(add([f[0] * Math.cos(a), f[1] * Math.cos(a), f[2] * Math.cos(a)], sole, -Math.sin(a)))
    // стопа не уходит в пол: если носок опустился ниже, приподнимается вся
    const ball = ankle[1] + f[1] * SIZE.ball + sole[1] * SIZE.step, under = Math.max(0, 0.012 - Math.min(ball, ball + toes[1] * SIZE.toe)), heel: V = [ankle[0], ankle[1] + under, ankle[2]]
    const g = unit(hand.f), palm = unit(add(hand.n, g, -dot(hand.n, g)))
    Object.assign(out.hip, {[side]: hip}); Object.assign(out.knee, {[side]: knee}); Object.assign(out.ankle, {[side]: heel})
    Object.assign(out.foot, {[side]: f}); Object.assign(out.sole, {[side]: sole}); Object.assign(out.toes, {[side]: toes})
    Object.assign(out.shoulder, {[side]: shoulder}); Object.assign(out.elbow, {[side]: elbow}); Object.assign(out.wrist, {[side]: wrist})
    Object.assign(out.fingers, {[side]: g}); Object.assign(out.palm, {[side]: palm}); Object.assign(out.thumb, {[side]: side === 'right' ? cross(g, palm) : cross(palm, g)})
    out.bend[side] = foot.bend; out.curl[side] = hand.curl; out.spread[side] = hand.spread
  }
  return {pelvis: k.pelvis, chest, neck, head, crown, face, up: dir(high), raise: k.raise, ...out}
}
/** Точки на кистях и стопах: середина ладони, кончики большого и среднего пальца, подушечка стопы и кончики пальцев ног. */
export function tips(j: Joints) {
  const on = <T,>(f: (s: Side) => T): Two<T> => ({right: f('right'), left: f('left')})
  const ball = on(s => add(add(j.ankle[s], j.foot[s], SIZE.ball), j.sole[s], SIZE.step))
  return {
    hand: on(s => add(j.wrist[s], j.fingers[s], SIZE.hand)), finger: on(s => add(j.wrist[s], j.fingers[s], SIZE.finger)),
    thumb: on(s => add(add(j.wrist[s], j.fingers[s], 0.08), j.thumb[s], 0.055)),
    ball, toe: on(s => add(ball[s], j.toes[s], SIZE.toe)),
  }
}
