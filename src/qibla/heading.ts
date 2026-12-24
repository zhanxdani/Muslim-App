import {round360} from './where'

/** Поворот от a к b по короткой стороне: плюс вправо, минус влево. */
export const turn = (a: number, b: number) => { const d = round360(b - a); return d > 180 ? d - 360 : d }

/** То, что присылает телефон. Поля webkit есть только у iPhone и iPad. */
export type Reading = {alpha: number | null; beta: number | null; gamma: number | null; absolute?: boolean; webkitCompassHeading?: number; webkitCompassAccuracy?: number}
/** degrees: градус от магнитного севера, куда смотрит верх экрана. tilt: наклон телефона. off: возможная ошибка компаса, её называет только iPhone. */
export type Heading = {degrees: number; tilt: number; off: number}

/**
 * null: телефон не знает, где север. Гадать нельзя.
 * screen: screen.orientation.angle, для Android. page: window.orientation, для iPhone и iPad: градус там всегда от верха
 * вертикально стоящего устройства, а screen.orientation.angle у iPad отсчитан от горизонтального и врёт на 90°.
 */
export function headingOf(e: Reading, screen: number, page = screen): Heading | null {
  const ios = Number.isFinite(e.webkitCompassHeading), off = (ios && e.webkitCompassAccuracy) || 0
  // пока iPhone не знает севера, он шлёт ноль и точность минус один
  if (off < 0 || !(ios || (e.absolute && Number.isFinite(e.alpha)))) return null
  const turned = round360(ios ? page : screen), beta = e.beta ?? 0, gamma = e.gamma ?? 0, rad = Math.PI / 180
  // экран набок: при наклоне в две стороны его верхний край уходит от оси телефона
  const skew = turned % 180 === 90 ? Math.atan2(Math.sin(beta * rad) * Math.sin(gamma * rad), Math.cos(gamma * rad)) / rad : 0
  return {degrees: round360((ios ? e.webkitCompassHeading! : 360 - e.alpha!) + turned - skew), tilt: Math.max(Math.abs(beta), Math.abs(gamma)), off}
}
/** Компас был и пропал: последний градус уже ничего не значит. */
export const LOST = 180

export type Side = 'right' | 'left' | 'here' | 'tilt' | 'rough'
/** Что сказать человеку. off: сколько осталось повернуть. У каждой границы запас, чтобы надпись не мигала: вошли по одному числу, вышли по другому. */
export function sideOf(h: Heading, off: number, was: Side | null): Side {
  if (h.tilt > (was === 'tilt' ? 45 : 55)) return 'tilt'
  if (h.off > (was === 'rough' ? 20 : 30)) return 'rough'
  if (Math.abs(off) <= (was === 'here' ? 8 : 5)) return 'here'
  return Math.abs(off) > 170 && (was === 'right' || was === 'left') ? was : off > 0 ? 'right' : 'left'
}
/** Стрелка без дрожи: мелкие скачки гаснут, а за быстрым поворотом она успевает. */
export function steady(was: number, now: number): number {
  const d = turn(was, now)
  return round360(was + d * Math.min(.6, .12 + Math.abs(d) / 60))
}
