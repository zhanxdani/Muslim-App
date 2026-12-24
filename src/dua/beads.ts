/** Чётки: пройденные бусины справа от просвета, остальные слева. Размеры в пикселях. */
const GAP = 58, STEP = 35, BIG = 7
export const ROUND = 33
/** Каждый круг из 33 заканчивает большая бусина. */
export const big = (i: number) => i % ROUND === ROUND - 1
/** Место бусины от середины просвета. */
export function beadAt(i: number, at: number): number {
  const done = i < at, from = done ? i : at, to = done ? at : i
  // большая бусина шире: соседи расступаются
  let wide = big(i) ? BIG : 0
  for (let k = from; k < to; k++) if (k !== i && big(k)) wide += BIG * 2
  const x = GAP / 2 + (done ? at - i - 1 : i - at) * STEP + wide
  return done ? x : -x
}
/** Рисуем только бусины у просвета: остальные всё равно за краем. */
export function beadsSeen(at: number, total: number, reach = 10): number[] {
  const from = Math.max(0, at - reach), to = Math.min(total, at + reach)
  return Array.from({length: Math.max(0, to - from)}, (_, k) => from + k)
}
