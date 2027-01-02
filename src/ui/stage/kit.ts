/* Детали, из которых собраны модели. Свет ложится ступенями, как на рисунках сайта: цвет, тень и блик. */
import {BoxGeometry, type BufferGeometry, type Color, CylinderGeometry, DataTexture, ExtrudeGeometry, LatheGeometry, LinearFilter, type Material, Mesh, MeshBasicMaterial, MeshToonMaterial, type MeshToonMaterialParameters, NearestFilter, RedFormat, Shape, SphereGeometry, SplineCurve, Vector2} from 'three'

let ramp: DataTexture | undefined
function steps() {
  if (!ramp) {
    ramp = new DataTexture(new Uint8Array([118, 176, 232, 255]), 4, 1, RedFormat)
    ramp.minFilter = ramp.magFilter = NearestFilter
    ramp.needsUpdate = true
  }
  return ramp
}
/** Матовая поверхность. */
export const clay = (color: Color | string, more: MeshToonMaterialParameters = {}) => new MeshToonMaterial({color, gradientMap: steps(), ...more})
let soft: DataTexture | undefined
/** Ткань и кожа: свет переходит в тень плавно. */
export function silk(color: Color | string, more: MeshToonMaterialParameters = {}) {
  if (!soft) {
    soft = new DataTexture(Uint8Array.from({length: 64}, (_, i) => { const t = Math.min(1, Math.max(0, (i / 63 - 0.3) / 0.66)); return 255 * (0.16 + 0.84 * t * t * (3 - 2 * t)) }), 64, 1, RedFormat)
    soft.minFilter = soft.magFilter = LinearFilter
    soft.needsUpdate = true
  }
  return new MeshToonMaterial({color, gradientMap: soft, ...more})
}
/** Светится сама: окно, огонь. */
export const lamp = (color: Color | string) => new MeshBasicMaterial({color})

export const put = (shape: BufferGeometry, skin: Material, x = 0, y = 0, z = 0) => { const m = new Mesh(shape, skin); m.position.set(x, y, z); return m }
export const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d)
/** Столбик или конус: радиус сверху и снизу, высота, число граней. */
export const tube = (top: number, bottom: number, h: number, sides = 36) => new CylinderGeometry(top, bottom, h, sides)
export const ball = (r: number, sides = 32) => new SphereGeometry(r, sides, Math.round(sides * 0.66))
/** Точёная форма: гладкая линия через точки [радиус, высота], повёрнутая вокруг оси. */
export const turned = (points: readonly (readonly [number, number])[], sides = 40, fine = 28) => new LatheGeometry(new SplineCurve(points.map(([r, y]) => new Vector2(r, y))).getPoints(fine).map(p => new Vector2(Math.max(0, p.x), p.y)), sides)
/** Купол-луковица, как на мечети в пейзаже. */
export const onion = (r: number, h: number) => [[r * 0.84, 0], [r * 0.98, h * 0.1], [r * 1.03, h * 0.24], [r * 0.93, h * 0.42], [r * 0.66, h * 0.6], [r * 0.34, h * 0.76], [r * 0.12, h * 0.9], [0, h]] as const
/** Стрельчатая арка шириной w и высотой h, толщиной d. Низ посередине в точке (0,0). */
export function arch(w: number, h: number, d: number) {
  const s = new Shape(), half = w / 2, turn = h * 0.52
  s.moveTo(-half, 0)
  s.lineTo(-half, turn)
  s.bezierCurveTo(-half, h * 0.8, -half * 0.42, h * 0.93, 0, h)
  s.bezierCurveTo(half * 0.42, h * 0.93, half, h * 0.8, half, turn)
  s.lineTo(half, 0)
  return new ExtrudeGeometry(s, {depth: d, bevelEnabled: false, curveSegments: 10})
}
/** Полумесяц радиуса r, рожками вправо. */
export function crescent(r: number, d: number) {
  const s = new Shape(), inner = r * 0.8, off = r * 0.42, x = (off * off + r * r - inner * inner) / (2 * off), y = Math.sqrt(r * r - x * x)
  s.absarc(0, 0, r, Math.atan2(y, x), 2 * Math.PI - Math.atan2(y, x), false)
  s.absarc(off, 0, inner, -Math.atan2(y, x - off), Math.atan2(y, x - off), true)
  const g = new ExtrudeGeometry(s, {depth: d, bevelEnabled: false, curveSegments: 16})
  g.translate(0, 0, -d / 2)
  return g
}
