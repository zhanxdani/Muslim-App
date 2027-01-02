/* Капля под выбранным пунктом. Каждый её край тянет к новому месту своя пружина: передний спешит, задний отстаёт,
   поэтому по дороге капля вытягивается, а на месте собирается и чуть пружинит. Весь путь считается заранее и отдаётся
   браузеру готовыми кадрами transform: их рисует видеочип, и движение не замирает, пока собирается страница. */
export type Span = {x: number; w: number; y?: number}
/** Кадр относительно нового места: сдвиг левого края и растяжение от него. */
export type Frame = {x: number; y: number; sx: number; sy: number}

const STEP = 1 / 240, SHOTS = 4, LIMIT = 0.66
type Spring = {at: number; v: number; to: number; k: number; c: number}
const spring = (at: number, to: number, k: number, c: number): Spring => ({at, v: 0, to, k, c})
const pull = (s: Spring) => { s.v += (s.k * (s.to - s.at) - s.c * s.v) * STEP; s.at += s.v * STEP }
const calm = (s: Spring) => Math.abs(s.to - s.at) < 0.25 && Math.abs(s.v) < 12

export function flow(from: Span, to: Span): {frames: Frame[]; ms: number} {
  const right = to.x + to.w / 2 >= from.x + from.w / 2
  const head: [number, number] = [620, 38], tail: [number, number] = [250, 27], [lk, lc] = right ? tail : head, [rk, rc] = right ? head : tail
  const l = spring(from.x, to.x, lk, lc), r = spring(from.x + from.w, to.x + to.w, rk, rc), y = spring(from.y ?? 0, to.y ?? 0, 360, 32)
  const all = [l, r, y], frames: Frame[] = []
  const shot = () => {
    const sx = Math.max(0.3, (r.at - l.at) / to.w), long = (r.at - l.at) / Math.max(from.w, to.w)
    frames.push({x: l.at - to.x, y: y.at - (to.y ?? 0), sx, sy: Math.max(0.7, Math.min(1.06, 1 / (1 + 0.3 * (long - 1))))})
  }
  shot()
  frames[0]!.sy = 1
  for (let n = 1; n * STEP < LIMIT && !all.every(calm); n++) { all.forEach(pull); if (n % SHOTS === 0) shot() }
  frames.push({x: 0, y: 0, sx: 1, sy: 1})
  return {frames, ms: Math.round((frames.length - 1) * STEP * SHOTS * 1000)}
}

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** Пускает каплю от прежнего места к нынешнему. Оба места: прямоугольники на экране; сама капля уже стоит на новом. */
export function pour(el: HTMLElement, from: DOMRect, to: DOMRect) {
  if (!from.width || !to.width || still()) return
  const {frames, ms} = flow({x: from.left, w: from.width, y: from.top + from.height / 2}, {x: to.left, w: to.width, y: to.top + to.height / 2})
  el.getAnimations?.().forEach(a => a.cancel())
  el.animate?.(frames.map(f => ({transform: `translate(${f.x.toFixed(2)}px,${f.y.toFixed(2)}px) scale(${f.sx.toFixed(4)},${f.sy.toFixed(4)})`})), {duration: ms, easing: 'linear'})
}
