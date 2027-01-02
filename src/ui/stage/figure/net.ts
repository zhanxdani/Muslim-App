/* Гладкая поверхность из простых форм. Формы (капсулы) сливаются друг с другом, как пластилин, а по готовой форме строится сетка треугольников. Считается только возле поверхности, поэтому успевает за движением. */
import type {V} from './body'

/** Капсула от a до b: радиус ra у начала и rb у конца. k: насколько мягко сливается с тем, что уже есть. cut: дальше этой плоскости (нормаль и расстояние) ничего нет. */
export type Prim = {a: V; b: V; ra: number; rb: number; k: number; cut?: readonly [V, number]}
/** Вся форма. floor: ниже этой высоты ничего нет. holes: что вырезано: шар, растянутый по осям (центр, три оси с длинами). fold: складки ткани, смещение поверхности в точке. */
export type Shape = {prims: readonly Prim[]; floor?: number; holes?: readonly Hole[]; fold?: (x: number, y: number, z: number) => number}
export type Hole = {at: V; axes: readonly [V, V, V]; size: readonly [number, number, number]}

const W = 16
function pack(prims: readonly Prim[]) {
  const d = new Float64Array(prims.length * W)
  prims.forEach((p, i) => {
    const o = i * W, e = [p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]] as const, l = e[0] * e[0] + e[1] * e[1] + e[2] * e[2]
    d.set([...p.a, ...e, l > 1e-9 ? 1 / l : 0, p.ra, p.rb - p.ra, p.k, p.cut ? 1 : 0, ...(p.cut ? [...p.cut[0], p.cut[1]] : [0, 0, 0, 0])], o)
  })
  return d
}
function one(d: Float64Array, o: number, x: number, y: number, z: number) {
  const px = x - d[o]!, py = y - d[o + 1]!, pz = z - d[o + 2]!, ex = d[o + 3]!, ey = d[o + 4]!, ez = d[o + 5]!
  let t = (px * ex + py * ey + pz * ez) * d[o + 6]!
  t = t < 0 ? 0 : t > 1 ? 1 : t
  const qx = px - ex * t, qy = py - ey * t, qz = pz - ez * t
  let v = Math.sqrt(qx * qx + qy * qy + qz * qz) - d[o + 7]! - d[o + 8]! * t
  if (d[o + 10]) { const c = x * d[o + 11]! + y * d[o + 12]! + z * d[o + 13]! - d[o + 14]!; if (c > v) v = c }
  return v
}
/** Вырезы числами: центр, три оси, делённые на свои длины, и самая короткая длина. */
const packHoles = (holes: readonly Hole[] = []) => holes.map(h => Float64Array.from([...h.at, ...h.axes.flatMap((a, i) => a.map(x => x / h.size[i]!)), Math.min(...h.size)]))
type Ready = {fold: Shape['fold']; holes: Float64Array[]; floor: number}
const ready = (s: Shape): Ready => ({fold: s.fold, holes: packHoles(s.holes), floor: s.floor ?? -1e3})
/** Значение в точке: меньше нуля внутри, больше нуля снаружи. Берутся только формы из списка near. */
function value(s: Ready, d: Float64Array, near: Int32Array, n: number, x: number, y: number, z: number) {
  let v = 1e3
  for (let i = 0; i < n; i++) {
    const o = near[i]! * W, b = one(d, o, x, y, z), k = d[o + 9]!
    if (k > 0) { const h = k - Math.abs(v - b); v = Math.min(v, b) - (h > 0 ? h * h / (4 * k) : 0) } else if (b < v) v = b
  }
  if (s.fold && v < 0.06 && v > -0.06) v += s.fold(x, y, z)
  for (let i = 0; i < s.holes.length; i++) {
    const h = s.holes[i]!, px = x - h[0]!, py = y - h[1]!, pz = z - h[2]!, a = px * h[3]! + py * h[4]! + pz * h[5]!, b = px * h[6]! + py * h[7]! + pz * h[8]!, e = px * h[9]! + py * h[10]! + pz * h[11]!, c = (1 - Math.sqrt(a * a + b * b + e * e)) * h[12]!
    if (c > v) v = c
  }
  if (s.floor - y > v) v = s.floor - y
  return v
}
/** Та же форма как простая функция: для проверок. */
export function field(s: Shape) {
  const d = pack(s.prims), all = Int32Array.from(s.prims, (_, i) => i), form = ready(s)
  return (p: V) => value(form, d, all, all.length, p[0], p[1], p[2])
}

/** Сторона блока в клетках: блоки, через которые поверхность не проходит, пропускаются целиком. */
const B = 4
/** Строитель сетки. Память берётся один раз и используется снова на каждом кадре. */
export function mesher() {
  let room = 6000, cells = 0
  const m = {position: new Float32Array(room * 3), normal: new Float32Array(room * 3), index: new Uint32Array(room * 7), run}
  let grid = new Float32Array(0), seen = new Int32Array(0), vert = new Int32Array(0), turn = 0
  function grow() {
    room *= 2
    const p = new Float32Array(room * 3), n = new Float32Array(room * 3), x = new Uint32Array(room * 7)
    p.set(m.position); n.set(m.normal); x.set(m.index)
    m.position = p; m.normal = n; m.index = x
  }
  /** rough: нормали берутся из готовой сетки. Это быстрее и годится, пока фигура движется. */
  function run(s: Shape, step: number, rough = false) {
    const d = pack(s.prims), form = ready(s), count = s.prims.length, near = new Int32Array(count), far = new Float64Array(count)
    let soft = 0
    const lo = [1e3, 1e3, 1e3], hi = [-1e3, -1e3, -1e3]
    for (const p of s.prims) { soft = Math.max(soft, p.k); const r = Math.max(p.ra, p.rb); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i]!, p.a[i]! - r, p.b[i]! - r); hi[i] = Math.max(hi[i]!, p.a[i]! + r, p.b[i]! + r) } }
    const pad = soft / 3 + step * 2
    if (s.floor !== undefined) lo[1] = Math.max(lo[1]!, s.floor)
    const blocks = lo.map((l, i) => Math.ceil((hi[i]! - l + pad * 2) / step / B)) as [number, number, number], [bx, by, bz] = blocks
    const x0 = lo[0]! - pad, y0 = lo[1]! - pad, z0 = lo[2]! - pad, nx = bx * B + 1, ny = by * B + 1, nxy = nx * ny, total = nxy * (bz * B + 1)
    if (total > cells) { cells = total; grid = new Float32Array(total); seen = new Int32Array(total); vert = new Int32Array(total); turn = 0 }
    turn++
    // turn отмечает, какие углы сетки посчитаны на этот раз; вершина клетки хранится со сдвигом, чтобы не чистить память
    const R = B * step * 0.8661, base = turn
    let vertices = 0, ends = 0
    const e = step * 0.4, live: number[] = []
    for (let bk = 0; bk < bz; bk++) for (let bj = 0; bj < by; bj++) for (let bi = 0; bi < bx; bi++) {
      const cx = x0 + (bi + 0.5) * B * step, cy = y0 + (bj + 0.5) * B * step, cz = z0 + (bk + 0.5) * B * step
      let least = 1e3, n = 0
      for (let i = 0; i < count; i++) { const v = one(d, i * W, cx, cy, cz); far[i] = v; if (v < least) least = v }
      if (least > R + soft / 2 + 0.02) continue
      for (let i = 0; i < count; i++) if (far[i]! <= least + 2 * R + soft) near[n++] = i
      // поверхность дальше, чем угол блока: считать в нём нечего
      if (Math.abs(value(form, d, near, n, cx, cy, cz)) > R + 0.012) continue
      const i0 = bi * B, j0 = bj * B, k0 = bk * B
      for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) {
        const at = i0 + i + (j0 + j) * nx + (k0 + k) * nxy
        if (seen[at] !== base) { seen[at] = base; grid[at] = value(form, d, near, n, x0 + (i0 + i) * step, y0 + (j0 + j) * step, z0 + (k0 + k) * step) }
      }
      for (let k = 0; k < B; k++) for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
        const at = i0 + i + (j0 + j) * nx + (k0 + k) * nxy
        let px = 0, py = 0, pz = 0, hits = 0
        const inside = +(grid[at]! < 0) + +(grid[at + 1]! < 0) + +(grid[at + nx]! < 0) + +(grid[at + nx + 1]! < 0) + +(grid[at + nxy]! < 0) + +(grid[at + nxy + 1]! < 0) + +(grid[at + nxy + nx]! < 0) + +(grid[at + nxy + nx + 1]! < 0)
        vert[at] = -1
        if (!inside || inside === 8) continue
        // вершина стоит посередине между точками, где рёбра клетки пересекают поверхность
        for (let c = 0; c < 8; c++) for (let a = 0; a < 3; a++) if (!(c >> a & 1)) {
          const o = c | 1 << a, g = grid[at + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * nxy]!, h = grid[at + (o & 1) + (o >> 1 & 1) * nx + (o >> 2) * nxy]!
          if (g < 0 === h < 0) continue
          const t = g / (g - h)
          px += (c & 1) + (a === 0 ? t : 0); py += (c >> 1 & 1) + (a === 1 ? t : 0); pz += (c >> 2) + (a === 2 ? t : 0); hits++
        }
        let x = x0 + (i0 + i + px / hits) * step, y = y0 + (j0 + j + py / hits) * step, z = z0 + (k0 + k + pz / hits) * step
        // нормаль по четырём соседним точкам, и вершина ещё раз подвигается к самой поверхности
        let gx: number, gy: number, gz: number, off = 0
        if (rough) {
          const a = grid[at]!, b = grid[at + 1]!, c = grid[at + nx]!, f = grid[at + nx + 1]!, g = grid[at + nxy]!, h = grid[at + nxy + 1]!, o = grid[at + nxy + nx]!, t = grid[at + nxy + nx + 1]!, u = px / hits, v = py / hits, w = pz / hits
          gx = ((b - a) * (1 - v) + (f - c) * v) * (1 - w) + ((h - g) * (1 - v) + (t - o) * v) * w
          gy = ((c - a) * (1 - u) + (f - b) * u) * (1 - w) + ((o - g) * (1 - u) + (t - h) * u) * w
          gz = ((g - a) * (1 - u) + (h - b) * u) * (1 - v) + ((o - c) * (1 - u) + (t - f) * u) * v
        } else {
          const p = value(form, d, near, n, x + e, y - e, z - e), q = value(form, d, near, n, x - e, y - e, z + e), r = value(form, d, near, n, x - e, y + e, z - e), w = value(form, d, near, n, x + e, y + e, z + e)
          gx = p - q - r + w; gy = -p - q + r + w; gz = -p + q - r + w
          off = Math.max(-step / 2, Math.min(step / 2, (p + q + r + w) / 4)) * 0.9
        }
        const l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1
        gx /= l; gy /= l; gz /= l
        x -= gx * off; y -= gy * off; z -= gz * off
        if (s.floor !== undefined && y < s.floor) y = s.floor
        if (vertices + 1 >= room) grow()
        const o = vertices * 3
        m.position[o] = x; m.position[o + 1] = y; m.position[o + 2] = z
        m.normal[o] = gx; m.normal[o + 1] = gy; m.normal[o + 2] = gz
        vert[at] = vertices++
        live.push(at)
      }
    }
    // каждое ребро сетки, которое пересекает поверхность, даёт четырёхугольник между четырьмя клетками вокруг него
    const hop = [1, nx, nxy] as const
    for (const at of live) for (let a = 0; a < 3; a++) {
      const g = grid[at]! < 0, h = grid[at + hop[a]!]! < 0
      if (g === h) continue
      const u = hop[(a + 1) % 3]!, v = hop[(a + 2) % 3]!, p = vert[at]!, q = vert[at - u]!, r = vert[at - u - v]!, t = vert[at - v]!
      if (ends + 6 > m.index.length) grow()
      if (g) m.index.set([p, q, r, p, r, t], ends); else m.index.set([p, r, q, p, t, r], ends)
      ends += 6
    }
    return {vertices, triangles: ends / 3}
  }
  return m
}
