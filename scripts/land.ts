/**
 * Берега для карты «Дорога до Мекки»: весь мир из Natural Earth 1:50m (общественное достояние), упрощено до 14 км, мелкие острова убраны.
 * Запуск: npx tsx scripts/land.ts <land-50m.json из пакета world-atlas>
 * Пишет src/data/land.json: каждый берег это один ряд чисел, широта и долгота в десятых долях градуса, первая точка целиком, дальше шаги от предыдущей.
 */
import {readFileSync, writeFileSync} from 'node:fs'

type Point = [lng: number, lat: number]
type Topo = {transform: {scale: Point; translate: Point}; arcs: Point[][]; objects: {land: {geometries: {type: string; arcs: number[][][] | number[][]}[]}}}
const topo = JSON.parse(readFileSync(process.argv[2]!, 'utf8')) as Topo, KM = 111.2, ROUGH = 14, SMALL = 1500
const arcs = topo.arcs.map(arc => { let x = 0, y = 0; return arc.map(([dx, dy]): Point => [(x += dx) * topo.transform.scale[0] + topo.transform.translate[0], (y += dy) * topo.transform.scale[1] + topo.transform.translate[1]]) })
const ring = (ids: number[]) => ids.flatMap((id, i) => { const arc = id < 0 ? [...arcs[~id]!].reverse() : arcs[id]!; return i ? arc.slice(1) : arc })
const flat = (ps: Point[]) => { const k = Math.cos((ps.reduce((n, p) => n + p[1], 0) / ps.length) * Math.PI / 180); return ps.map(([x, y]): Point => [x * k * KM, y * KM]) }
const area = (ps: Point[]) => Math.abs(flat(ps).reduce((sum, [x, y], i, all) => { const [nx, ny] = all[(i + 1) % all.length]!; return sum + x * ny - nx * y }, 0) / 2)
/** Дуглас и Пекер: остаются только точки, без которых берег уйдёт дальше ROUGH. */
function thin(ps: Point[]): Point[] {
  if (ps.length < 3) return ps
  const [a, b] = [ps[0]!, ps.at(-1)!], k = Math.cos(((a[1] + b[1]) / 2) * Math.PI / 180)
  let far = 0, at = 0
  ps.forEach(([x, y], i) => {
    const dx = (b[0] - a[0]) * k, dy = b[1] - a[1], px = (x - a[0]) * k, py = y - a[1], long = dx * dx + dy * dy, u = long ? Math.max(0, Math.min(1, (px * dx + py * dy) / long)) : 0
    const d = Math.hypot(px - u * dx, py - u * dy) * KM
    if (d > far) { far = d; at = i }
  })
  return far > ROUGH ? [...thin(ps.slice(0, at + 1)).slice(0, -1), ...thin(ps.slice(at))] : [a, b]
}
const rings = topo.objects.land.geometries.flatMap(g => (g.type === 'MultiPolygon' ? (g.arcs as number[][][]).flat() : (g.arcs as number[][]))).map(ring).filter(r => area(r) > SMALL)
let points = 0
const out = rings.map(r => {
  const half = Math.floor(r.length / 2), ps = [...thin(r.slice(0, half + 1)).slice(0, -1), ...thin(r.slice(half)).slice(0, -1)].map(([x, y]) => [Math.round(y * 10), Math.round(x * 10)] as const).filter((p, i, all) => !i || p[0] !== all[i - 1]![0] || p[1] !== all[i - 1]![1])
  points += ps.length
  return ps.length < 3 ? [] : ps.flatMap(([y, x], i) => (i ? [y - ps[i - 1]![0], x - ps[i - 1]![1]] : [y, x]))
}).filter(r => r.length)
writeFileSync('src/data/land.json', JSON.stringify(out))
console.log(`${out.length} берегов, ${points} точек`)
