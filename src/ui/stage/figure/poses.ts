/* Восемь поз намаза и то, как человек переходит из одной в другую. Откуда взята каждая подробность, написано в источниках шага (content/prayers) и в листе имама. */
import type {PoseId} from '@/content/poses'
import type {Sex} from '@/content/schema'
import {KNEE, SIZE, solve, type Foot, type Hand, type Key, type Two, type V} from './body'

type Lay = Omit<Hand, 'curl' | 'spread'> & Partial<Pick<Hand, 'curl' | 'spread'>>
/** Правая и левая, одинаковые: x здесь считается наружу от тела. */
const mirror = (v: V, m: number): V => [v[0] * m, v[1], v[2]]
const turnHand = (h: Lay, m: number): Hand => ({curl: 0.1, spread: 0, ...h, at: mirror(h.at, m), pole: mirror(h.pole, m), f: mirror(h.f, m), n: mirror(h.n, m)})
const turnFoot = (h: Foot, m: number): Foot => ({...h, at: mirror(h.at, m), knee: mirror(h.knee, m), f: mirror(h.f, m), n: mirror(h.n, m)})
const hands = (right: Lay, left: Lay = right): Two<Hand> => ({right: turnHand(right, -1), left: turnHand(left, 1)})
const feet = (right: Foot, left: Foot = right): Two<Foot> => ({right: turnFoot(right, -1), left: turnFoot(left, 1)})

/* Опоры. Стоя стопы ровно, между ними четыре пальца. На коленях пальцы ног остаются на том же месте, пятка поднята. */
const FLAT: Foot = {at: [0.085, 0.075, -0.3], knee: [0.09, 0.48, -0.2], f: [0, 0, 1], n: [0, -1, 0], bend: 0}
const TIPTOE: Foot = {at: [0.1, 0.158, -0.192], knee: [0.11, 0.066, 0.208], f: [0, -0.9, 0.43], n: [0, -0.43, -0.9], bend: 0.72}
const KNEE_Z = TIPTOE.at[2] + Math.sqrt(SIZE.shin ** 2 - (TIPTOE.at[1] - KNEE) ** 2)
/** Таз над коленями: a показывает, насколько бёдра откинуты назад от вертикали. */
const over = (a: number): V => [0, KNEE + SIZE.thigh * Math.cos(a), KNEE_Z - SIZE.thigh * Math.sin(a)]
const UP: V = [0, 0.902, -0.29]

const SIDE: Lay = {at: [0.235, 0.87, -0.265], pole: [0.25, 0, -1], f: [0, -1, 0.06], n: [-1, 0, 0], curl: 0.3}
const LAP: Lay = {at: [0.19, 0.5, 0.2], pole: [0.5, 0, -1], f: [0, -0.8, 0.6], n: [0, -0.6, -0.8], curl: 0.15}
const key = (k: Partial<Key> & Pick<Key, 'pelvis' | 'lean' | 'hand' | 'foot'>): Key => ({nod: 0.1, turn: 0, raise: 0, ...k})

/* Стоя */
const standing = (sex: Sex): Record<'takbir' | 'qiyam' | 'qawma' | 'ruku', Key> => {
  const man = sex === 'male'
  return {
    takbir: key({pelvis: UP, lean: [-0.02, 0.02], nod: 0, foot: feet(FLAT), hand: hands(man
      ? {at: [0.198, 1.452, -0.222], pole: [0.55, -1, 0.5], f: [-0.03, 1, -0.16], n: [0, 0, 1], spread: 0.2, curl: 0.04}
      : {at: [0.215, 1.275, -0.2], pole: [0.5, -1, -0.1], f: [0.04, 1, 0], n: [0, 0, 1], spread: 0.1, curl: 0.04})}),
    qiyam: key({pelvis: UP, lean: [0, 0.03], nod: 0.3, foot: feet(FLAT), hand: man
      ? hands({at: [0.072, 0.955, -0.098], pole: [1, -0.15, -0.55], f: [-1, -0.06, 0.02], n: [0, 0, -1], curl: 0.22}, {at: [0.088, 0.94, -0.135], pole: [1, -0.15, -0.55], f: [-1, 0.02, 0.06], n: [0, 0, -1], curl: 0.1})
      : hands({at: [0.078, 1.212, -0.1], pole: [1, -0.55, -0.3], f: [-1, 0.05, 0.02], n: [0, 0, -1], curl: 0.12}, {at: [0.088, 1.196, -0.137], pole: [1, -0.55, -0.3], f: [-1, 0.1, 0.06], n: [0, 0, -1], curl: 0.1})}),
    qawma: key({pelvis: UP, lean: [0, 0.01], nod: 0.16, foot: feet(FLAT), hand: hands(SIDE)}),
    ruku: key(man
      ? {pelvis: [0, 0.897, -0.375], lean: [1.545, 1.54], nod: 1.57, foot: feet(FLAT), hand: hands({at: [0.108, 0.552, -0.165], pole: [1, 0.1, -0.2], f: [0, -1, -0.28], n: [0, 0.2, -1], curl: 0.3, spread: 1})}
      : {pelvis: [0, 0.897, -0.36], lean: [0.95, 1.25], nod: 1.2, foot: feet(FLAT), hand: hands({at: [0.1, 0.585, -0.145], pole: [0.4, 0.1, -1], f: [0, -1, -0.32], n: [0, 0.25, -1], curl: 0.15, spread: 0})}),
  }
}

/* На коленях и на полу */
const FLOOR: Lay = {at: [0.185, 0.044, 0.645], pole: [1, 0.5, 0.05], f: [0, 0, 1], n: [0, -1, 0], curl: 0}
const SIT: Lay = {at: [0.125, 0.262, 0.0], pole: [0.9, 0, -1], f: [-0.04, -0.34, 0.94], n: [0, -0.94, -0.34], curl: 0.06}
const low = {
  male: {
    sujud: key({pelvis: over(0.03), lean: [1.84, 2.5], nod: 1.95, foot: feet(TIPTOE), hand: hands(FLOOR)}),
    /* руки уже на полу, голова ещё поднята */
    hands: key({pelvis: over(0.03), lean: [1.45, 1.78], nod: 1.35, foot: feet(TIPTOE), hand: hands({...FLOOR, pole: [0.5, 0, -1]})}),
    sit: key({pelvis: over(1.2), lean: [0.1, 0.02], nod: 0.36, foot: feet({...TIPTOE, at: [0.135, 0.158, -0.191], knee: [0.13, 0.066, 0.208]}, {at: [0.065, 0.045, -0.2], knee: [0.13, 0.066, 0.205], f: [-0.62, -0.24, -0.78], n: [0, 1, 0], bend: 0}), hand: hands(SIT)}),
  },
  female: {
    sujud: key({pelvis: over(1.05), lean: [1.3, 2.05], nod: 1.95, foot: feet(TIPTOE), hand: hands({...FLOOR, at: [0.165, 0.044, 0.325], pole: [0.03, 0.3, -1]})}),
    hands: key({pelvis: over(0.8), lean: [1.0, 1.5], nod: 1.2, foot: feet(TIPTOE), hand: hands({...FLOOR, at: [0.165, 0.044, 0.44], pole: [0.25, 0, -1]})}),
    sit: key({pelvis: [0, 0.135, -0.11], lean: [0.06, 0.02], nod: 0.36, foot: feet({at: [0.325, 0.07, -0.02], knee: [0.11, 0.1, 0.3], f: [0.72, -0.06, -0.66], n: [0.5, -0.45, 0.6], bend: 0}, {at: [-0.16, 0.065, 0.0], knee: [0.14, 0.07, 0.3], f: [-0.8, 0, -0.5], n: [0.3, -0.5, -0.5], bend: 0}), hand: hands({...SIT, at: [0.12, 0.25, 0.02], f: [-0.04, -0.15, 0.99], n: [0, -0.99, -0.15]}, {...SIT, at: [0.12, 0.242, 0.02], f: [-0.04, -0.25, 0.97], n: [0, -0.97, -0.25]})}),
  },
} satisfies Record<Sex, Record<string, Key>>

/* Промежуточные положения: присел и стоит на коленях */
const CROUCH = key({pelvis: [0, 0.56, -0.3], lean: [0.55, 0.5], nod: 0.4, foot: feet({...TIPTOE, at: [0.09, 0.13, -0.22], f: [0, -0.62, 0.78], n: [0, -0.78, -0.62], bend: 0.42, knee: [0.11, 0.42, 0.06]}), hand: hands({...LAP, at: [0.17, 0.5, -0.02]})})
const KNEEL = key({pelvis: over(0.08), lean: [0.12, 0.1], nod: 0.35, foot: feet(TIPTOE), hand: hands({...LAP, at: [0.2, 0.44, 0.215], f: [0, -1, 0.1], n: [-0.3, 0, -1]})})

const RIGHT = -1.12
export const KEYS: Record<Sex, Record<PoseId, Key>> = Object.fromEntries((['male', 'female'] as const).map(sex => {
  const {sit, sujud} = low[sex]
  return [sex, {...standing(sex), sujud, jalsa: sit, qada: {...sit, point: true}, salam: {...sit, nod: 0.2, turns: [RIGHT, -RIGHT]}}]
})) as never

const group = (id: PoseId) => (id === 'sujud' ? 'sujud' : id === 'jalsa' || id === 'qada' || id === 'salam' ? 'sit' : 'stand')
/** Через какие положения идёт движение. Вниз: колени, руки, лоб. Вверх наоборот, и руками о пол не опираются. */
function between(a: PoseId, b: PoseId, sex: Sex): Key[] {
  const from = group(a), to = group(b), {hands: down} = low[sex], up = KEYS[sex].qawma
  if (from === to) return []
  const first = a === 'ruku' ? [up] : [], last = b === 'ruku' ? [up] : []
  if (from === 'stand') return [...first, CROUCH, KNEEL, ...(to === 'sujud' ? [down] : [])]
  if (to === 'stand') return [...(from === 'sujud' ? [down] : []), KNEEL, CROUCH, ...last]
  return [down]
}

/* Плавное движение через несколько положений: скорость нигде не меняется рывком и фигура не проскакивает мимо. */
function curve(ys: number[], xs: number[]) {
  const n = ys.length, d = ys.slice(1).map((y, i) => (y - ys[i]!) / (xs[i + 1]! - xs[i]!)), m = new Array<number>(n).fill(0)
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1]! * d[i]! <= 0 ? 0 : 2 * d[i - 1]! * d[i]! / (d[i - 1]! + d[i]!)
  m[0] = d[0] ?? 0; m[n - 1] = d.at(-1) ?? 0
  return (x: number, i: number) => {
    const h = xs[i + 1]! - xs[i]!, t = (x - xs[i]!) / h, u = t * t, w = u * t
    return ys[i]! * (2 * w - 3 * u + 1) + m[i]! * h * (w - 2 * u + t) + ys[i + 1]! * (3 * u - 2 * w) + m[i + 1]! * h * (w - u)
  }
}
type Quat = [number, number, number, number]
/** Поворот, который ставит (вбок, вперёд, ладонь) по осям. */
function quat(f: V, n: V): Quat {
  const l = Math.hypot(...f) || 1, y: V = [f[0] / l, f[1] / l, f[2] / l], k = n[0] * y[0] + n[1] * y[1] + n[2] * y[2], a: V = [n[0] - y[0] * k, n[1] - y[1] * k, n[2] - y[2] * k], q = Math.hypot(...a) || 1, z: V = [a[0] / q, a[1] / q, a[2] / q]
  const x: V = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]], tr = x[0] + y[1] + z[2]
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4] }
  if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s] }
  if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s] }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2
  return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]
}
const axes = ([x, y, z, w]: Quat): {f: V; n: V} => ({f: [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)], n: [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]})
function spin(a: Quat, b: Quat, t: number): Quat {
  let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]
  const m = c < 0 ? -1 : 1
  c = Math.min(1, Math.abs(c))
  const o = Math.acos(c), s = Math.sin(o), p = s < 1e-4 ? 1 - t : Math.sin((1 - t) * o) / s, q = (s < 1e-4 ? t : Math.sin(t * o) / s) * m
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q, a[3] * p + b[3] * q]
}

const nums = (k: Key) => [...k.pelvis, ...k.lean, k.nod, k.turn, k.raise, ...(['right', 'left'] as const).flatMap(s => [...k.hand[s].at, ...k.hand[s].pole, k.hand[s].curl, k.hand[s].spread, ...k.foot[s].at, ...k.foot[s].knee, k.foot[s].bend])]
/** Насколько далеко одна поза от другой: по этому делится время, чтобы тело шло ровно. */
const gone = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const far = (a: Key, b: Key) => { const p = solve(a, 'male'), q = solve(b, 'male'); return Math.max(0.3, gone(p.head, q.head) * 1.25, gone(p.pelvis, q.pelvis) * 1.25, gone(p.wrist.right, q.wrist.right)) }
const ease = (t: number) => t * t * (3 - 2 * t)

export type Route = {seconds: number; at: (t: number) => Key}
/** Движение через все положения подряд. t от 0 до 1. */
export function through(keys: readonly Key[]): Route {
  const all = keys.map(nums), steps = keys.slice(1).map((k, i) => far(keys[i]!, k)), whole = steps.reduce((a, b) => a + b, 0), xs = [0]
  for (const s of steps) xs.push(xs.at(-1)! + s / whole)
  const lines = all[0]!.map((_, c) => curve(all.map(a => a[c]!), xs)), spins = keys.map(k => (['right', 'left'] as const).flatMap(s => [quat(k.hand[s].f, k.hand[s].n), quat(k.foot[s].f, k.foot[s].n)]))
  return {
    seconds: Math.min(3.2, 0.5 + whole * 0.9),
    at(t) {
      if (t <= 0) return keys[0]!
      if (t >= 1) return keys.at(-1)!
      const x = ease(t); let i = 0
      while (i < keys.length - 2 && x > xs[i + 1]!) i++
      const part = (x - xs[i]!) / (xs[i + 1]! - xs[i]!), v = lines.map(l => l(x, i)), turn = spins[i]!.map((q, j) => axes(spin(q, spins[i + 1]![j]!, part)))
      let c = 0
      const one = () => v[c++]!, three = (): V => [one(), one(), one()]
      const pelvis = three(), lean = [one(), one()] as const, nod = one(), head = one(), raise = one(), hand = {} as Two<Hand>, foot = {} as Two<Foot>
      for (const [n, s] of (['right', 'left'] as const).entries()) { hand[s] = {at: three(), pole: three(), curl: one(), spread: one(), ...turn[n * 2]!}; foot[s] = {at: three(), knee: three(), bend: one(), ...turn[n * 2 + 1]!} }
      return {pelvis, lean, nod, turn: head, raise, hand, foot}
    },
  }
}
/** Движение из позы a в позу b. start: если фигура ещё не дошла до a, движение начинается там, где она сейчас. */
export const route = (a: PoseId, b: PoseId, sex: Sex, start: Key = KEYS[sex][a]): Route => through([start, ...between(a, b, sex), KEYS[sex][b]])
/** Из какой позы обычно приходят в эту. */
export const BEFORE: Record<PoseId, PoseId> = {takbir: 'qawma', qiyam: 'takbir', ruku: 'qiyam', qawma: 'ruku', sujud: 'qawma', jalsa: 'sujud', qada: 'sujud', salam: 'qada'}
