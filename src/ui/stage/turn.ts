/* Поворот модели рукой. Здесь только счёт: его можно проверить без экрана. Углы в радианах, время в секундах. */
export type Turn = {yaw: number; pitch: number; vy: number; vp: number}
/** free: модель можно обойти кругом. Иначе её можно только покачать на reach в каждую сторону, и она возвращается на место. tilt: пределы наклона, level: обычный наклон. */
export type Rule = {free: boolean; reach: number; tilt: readonly [number, number]; level: number}

/** Как быстро гаснет докрутка и как быстро модель возвращается, в долях за секунду. */
const DRAG = 3.2, PULL = 3.4, FAST = 9
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const yawIn = (yaw: number, r: Rule) => (r.free ? yaw : clamp(yaw, -r.reach, r.reach))

export const still = (yaw = 0, pitch = 0): Turn => ({yaw, pitch, vy: 0, vp: 0})
/** Рука сдвинула модель на dx и dy за dt секунд. */
export function push(t: Turn, dx: number, dy: number, dt: number, r: Rule): Turn {
  const yaw = yawIn(t.yaw + dx, r), pitch = clamp(t.pitch + dy, r.tilt[0], r.tilt[1]), k = 1 / Math.max(dt, 1 / 240)
  return {yaw, pitch, vy: clamp((yaw - t.yaw) * k, -FAST, FAST), vp: 0}
}
/** Шаг без руки: докрутка гаснет, наклон выравнивается, закреплённая модель возвращается на место. */
export function coast(t: Turn, dt: number, r: Rule): Turn {
  const step = clamp(dt, 0, 0.1), back = 1 - Math.exp(-PULL * step), vy = clamp(t.vy, -FAST, FAST) * Math.exp(-DRAG * step)
  let yaw = yawIn(t.yaw + vy * step, r)
  if (!r.free) yaw -= yaw * back
  return {yaw, pitch: t.pitch + (r.level - t.pitch) * back, vy, vp: 0}
}
/** Возвращает модель к её лучшей стороне кратчайшим путём: лишние полные обороты не раскручиваются. */
export function home(t: Turn, dt: number): Turn {
  const full = Math.PI * 2, near = t.yaw - full * Math.round(t.yaw / full)
  return {...t, yaw: near * Math.exp(-PULL * clamp(dt, 0, 0.1)), vy: 0}
}
/** Модель стоит: кадры можно не рисовать. */
export const resting = (t: Turn, r: Rule) => Math.abs(t.vy) < 0.004 && Math.abs(t.pitch - r.level) < 0.002 && (r.free || Math.abs(t.yaw) < 0.002)
