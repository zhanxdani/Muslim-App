/* Плавные линии пейзажа. Всё считается одинаково при сборке и в браузере, случайных чисел здесь нет. */
export type P = readonly [number, number]
const r = Math.round
const at = ([x, y]: P) => `${r(x)} ${r(y)}`

/** Гладкая линия через все точки. pull: насколько она мягкая. */
export function smooth(points: readonly P[], pull = 0.17, start = 'M'): string {
  const p = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))]!
  return points.map((q, i) => {
    if (!i) return start + at(q)
    const [a, b, d] = [p(i - 2), p(i - 1), p(i + 1)]
    return `C${at([b[0] + (q[0] - a[0]) * pull, b[1] + (q[1] - a[1]) * pull])} ${at([q[0] - (d[0] - b[0]) * pull, q[1] - (d[1] - b[1]) * pull])} ${at(q)}`
  }).join('')
}
/** Холм или хребет: гладкая линия, закрытая снизу. */
export const land = (points: readonly P[], base: number, pull?: number) => `${smooth(points, pull)}L${at([points.at(-1)![0], base])} ${at([points[0]![0], base])}Z`

/** Повторяемый ряд чисел от 0 до 1. */
const dice = (seed: number) => { let n = seed * 7919 + 13; return () => (n = (n * 48271) % 2147483647) / 2147483647 }

// хребет: отступ от вершины в долях ширины склона и высота в долях горы
const LEFT = [[-1, 0], [-0.8, 0.13], [-0.62, 0.3], [-0.47, 0.41], [-0.34, 0.6], [-0.22, 0.71], [-0.11, 0.9]] as const
const RIGHT = [[0.1, 0.91], [0.2, 0.75], [0.35, 0.63], [0.49, 0.43], [0.66, 0.31], [0.82, 0.13], [1, 0]] as const
/** Гора: тело, две теневые грани и снег. Снег и тени рисуются шире и обрезаются по телу. snow: до какой высоты спускается снег. */
export function peak({x, top, left, right, base, snow = 0.6, seed = 1}: {x: number; top: number; left: number; right: number; base: number; snow?: number; seed?: number}) {
  const h = base - top, roll = dice(seed), spot = (u: number, v: number): P => [x + u * (u < 0 ? left : right), base - v * h]
  const worn = ([u, v]: readonly [number, number]) => (v ? spot(u + (roll() - 0.5) * 0.05, v + (roll() - 0.5) * 0.07) : spot(u, v))
  const body = `${smooth([...LEFT.map(worn), spot(0, 1), ...RIGHT.map(worn)], 0.16)}Z`
  const ridge = ([[0, 1.02], [0.05, 0.87], [-0.05, 0.73], [0.06, 0.57], [-0.03, 0.4], [0.1, 0.22], [0.03, 0]] as const).map(([u, v]) => spot(u, v))
  const spur = ([[-0.33, 0.64], [-0.27, 0.5], [-0.37, 0.36], [-0.26, 0.2], [-0.34, 0]] as const).map(([u, v]) => spot(u, v)), back = ([[-0.1, 0], [-0.2, 0.22], [-0.14, 0.42], [-0.24, 0.56], [-0.33, 0.64]] as const).map(([u, v]) => spot(u, v))
  const shade = `${smooth(ridge)}L${at(spot(1, 0))} ${at(spot(1, 1))}Z${smooth(spur)}${smooth(back, 0.17, 'L')}Z`
  const edge = Array.from({length: 15}, (_, i): P => spot(-0.7 + i * 0.1, snow + (i % 2 ? 0.05 : -0.05) + (roll() - 0.5) * 0.12))
  return {body, shade, snow: `${smooth(edge, 0.2)}L${at(spot(0.7, 1.1))} ${at(spot(-0.7, 1.1))}Z`}
}

/** Кромка леса из округлых ёлок. tall: средняя высота, bend: на сколько поднимается и опускается земля. */
export function forest({from, to, y, tall, seed, bend = 0}: {from: number; to: number; y: number; tall: number; seed: number; bend?: number}) {
  const roll = dice(seed), whole = Math.round
  let x = from, floor = y, d = `M${from} ${y + tall}V${y}`
  while (x < to) {
    const h = whole(tall * (0.6 + roll() * 0.75)), w = whole(h * (0.56 + roll() * 0.16)), m = whole(w / 2), next = whole(y + bend * Math.sin((x + w) / 170)), k = next - floor
    d += `c${whole(w * 0.2)} ${-whole(h * 0.1)} ${whole(w * 0.36)} ${-whole(h * 0.62)} ${m - 1} ${2 - h}q1-3 2 0c${whole(w * 0.12)} ${whole(h * 0.38)} ${whole(w * 0.3)} ${whole(h * 0.9)} ${w - m - 1} ${h - 2 + k}`
    x += w; floor = next
  }
  return `${d}v${tall}Z`
}

/** Стрельчатая арка: середина основания, половина ширины, высота до изгиба. */
export const arch = (x: number, y: number, w: number, h: number) => `M${x - w} ${y}v${-h}C${x - w} ${y - h - w * .95} ${x - w * .22} ${y - h - w * .95} ${x} ${y - h - w * 1.7}C${x + w * .22} ${y - h - w * .95} ${x + w} ${y - h - w * .95} ${x + w} ${y - h}v${h}z`.replace(/\d+\.\d{2,}/g, n => String(+(+n).toFixed(1)))
/** Купол: широкий пояс, плавное сужение и тонкий кончик. */
export const onion = (x: number, y: number, w: number, h: number) => `M${x - w * .86} ${y}C${x - w * 1.2} ${y - h * .3} ${x - w * .98} ${y - h * .56} ${x - w * .52} ${y - h * .74}C${x - w * .2} ${y - h * .86} ${x - w * .05} ${y - h * .93} ${x} ${y - h}C${x + w * .05} ${y - h * .93} ${x + w * .2} ${y - h * .86} ${x + w * .52} ${y - h * .74}C${x + w * .98} ${y - h * .56} ${x + w * 1.2} ${y - h * .3} ${x + w * .86} ${y}z`.replace(/\d+\.\d{2,}/g, n => String(+(+n).toFixed(1)))
