import {describe, expect, test} from 'vitest'
import {POSES as IDS, type PoseId, type Sex} from '@/content/schema'
import {add, SEXES, SIZE, solve, tips, type V} from '@/ui/stage/figure/body'
import {dress, scarf} from '@/ui/stage/figure/cloth'
import {field, mesher, type Prim} from '@/ui/stage/figure/net'
import {pace, QUICK, ROUGH} from '@/ui/stage/figure/pace'
import {KEYS} from '@/ui/stage/figure/poses'

const ball: Prim = {a: [0, 0, 0], b: [0, 0, 0], ra: 0.3, rb: 0.3, k: 0}
/** Каждое ребро поверхности принадлежит ровно двум треугольникам: дыр нет. */
function holes(index: Uint32Array, n: number) {
  const edges = new Map<string, number>()
  for (let i = 0; i < n; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) { const p = index[i + a]!, q = index[i + b]!, k = p < q ? `${p} ${q}` : `${q} ${p}`; edges.set(k, (edges.get(k) ?? 0) + 1) }
  return [...edges.values()].filter(x => x % 2).length
}

describe('поверхность по формуле', () => {
  const m = mesher(), {vertices, triangles} = m.run({prims: [ball]}, 0.03)
  test('шар получается шаром', () => {
    expect(vertices).toBeGreaterThan(800)
    for (let i = 0; i < vertices; i++) expect(Math.hypot(m.position[i * 3]!, m.position[i * 3 + 1]!, m.position[i * 3 + 2]!)).toBeCloseTo(0.3, 2)
  })
  test('без дыр, и наружу смотрят и нормали, и треугольники', () => {
    expect(holes(m.index, triangles * 3)).toBe(0)
    for (let i = 0; i < triangles; i++) {
      const [a, b, c] = [0, 1, 2].map(k => { const v = m.index[i * 3 + k]!; return [m.position[v * 3]!, m.position[v * 3 + 1]!, m.position[v * 3 + 2]!] }) as [number[], number[], number[]]
      const u = b.map((x, k) => x - a[k]!), v = c.map((x, k) => x - a[k]!), n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!]
      expect(n[0]! * a[0]! + n[1]! * a[1]! + n[2]! * a[2]!).toBeGreaterThanOrEqual(0)
    }
    for (let i = 0; i < vertices; i++) expect(m.normal[i * 3]! * m.position[i * 3]! + m.normal[i * 3 + 1]! * m.position[i * 3 + 1]! + m.normal[i * 3 + 2]! * m.position[i * 3 + 2]!).toBeGreaterThan(0.29)
  })
  test('пол срезает поверхность ровно', () => {
    const cut = mesher(), {vertices: n} = cut.run({prims: [ball], floor: -0.1}, 0.03)
    let low = 1
    for (let i = 0; i < n; i++) low = Math.min(low, cut.position[i * 3 + 1]!)
    expect(low).toBeCloseTo(-0.1, 2)
  })
})

describe('подробность ткани в движении', () => {
  /** Устройство, на котором самый подробный кадр занимает ms, через n кадров. */
  const after = (ms: number, n: number, step = QUICK) => { for (let i = 0; i < n; i++) step = pace(step, ms * (QUICK / step) ** 2); return step }
  test('на быстром устройстве ткань остаётся подробной', () => expect(after(5, 60)).toBe(QUICK))
  test('на слабом за четверть секунды становится проще, и кадр дешевле вдвое', () => {
    const step = after(30, 8)
    expect(step).toBeGreaterThan(QUICK * 1.4)
    expect(after(30, 200)).toBe(ROUGH)
  })
  test('когда устройство освободилось, подробность возвращается', () => expect(after(3, 60, ROUGH)).toBe(QUICK))
  test('подробность не скачет туда и обратно', () => {
    for (const ms of [9, 12, 16, 20]) { const a = after(ms, 80), b = pace(a, ms * (QUICK / a) ** 2); expect(Math.abs(a - b), `${ms} мс`).toBeLessThan(0.0001) }
  })
})
describe('одежда', () => {
  const on = (id: PoseId, sex: Sex) => { const j = solve(KEYS[sex][id], sex); return {j, t: tips(j), robe: field(dress(j, sex)), veil: field(scarf(j))} }
  test('женщина закрыта во всех позах: открыты только лицо и кисти', () => {
    for (const id of IDS) {
      const {j, t, robe, veil} = on(id, 'female')
      for (const s of ['right', 'left'] as const) {
        for (const [what, p] of [['стопа', j.ankle[s]], ['носок', t.toe[s]], ['подушечка стопы', t.ball[s]], ['колено', j.knee[s]], ['локоть', j.elbow[s]], ['плечо', j.shoulder[s]]] as const) expect(robe(p), `${id}: ${what}`).toBeLessThan(-0.01)
        expect(robe(t.hand[s]), `${id}: кисть видна`).toBeGreaterThan(-0.045)
      }
      const at = (face: number, crown: number, k = SIZE.head): V => add(add(j.head, j.face, face * k), j.crown, crown * k)
      expect(veil(at(0, 1)), `${id}: темя`).toBeLessThan(0)
      expect(veil(at(-1, 0)), `${id}: затылок`).toBeLessThan(0)
      expect(veil(j.neck), `${id}: шея`).toBeLessThan(0)
      expect(veil(at(1, 0)), `${id}: лицо открыто`).toBeGreaterThan(0)
    }
  })
  test('у мужчины одежда выше щиколоток и закрывает колени и плечи', () => {
    for (const id of IDS) {
      const {j, t, robe} = on(id, 'male')
      for (const s of ['right', 'left'] as const) {
        expect(robe(j.knee[s]), `${id}: колено`).toBeLessThan(-0.03)
        expect(robe(j.shoulder[s]), `${id}: плечо`).toBeLessThan(-0.01)
        expect(robe(t.finger[s]), `${id}: пальцы рук видны`).toBeGreaterThan(-0.02)
      }
      expect(robe(t.toe.right), `${id}: пальцы ног видны`).toBeGreaterThan(0)
    }
  })
  test('одежда свободная: сзади ткань не обрисовывает ноги и бёдра по отдельности', () => {
    for (const sex of SEXES) for (const id of IDS) {
      const {j, robe} = on(id, sex), hip = (j.hip.right[1] + j.hip.left[1]) / 2, side = Math.abs(j.hip.left[0] - j.hip.right[0]) / 2
      /** Где ткань начинается, если идти сзади вперёд на этой высоте. */
      const from = (x: number, y: number) => { for (let z = -1.2; z < 1; z += 0.004) if (robe([x, y, z]) < 0) return z; return 9 }
      // сидя ниже бёдер уже стопы: там сравнивать нечего
      for (let y = hip > 0.4 ? 0.06 : hip - 0.02; y <= hip + 0.06; y += 0.02) {
        const lobes = Math.min(from(side, y), from(-side, y))
        if (lobes < 1) expect(from(0, y) - lobes, `${sex} ${id}, высота ${y.toFixed(2)}`).toBeLessThan(0.02)
      }
    }
  })
  test('ладони лежат на одежде, а не под ней: пальцы видны целиком', () => {
    for (const sex of SEXES) for (const id of ['jalsa', 'qada', 'salam'] as const) {
      const {j, t, robe} = on(id, sex)
      for (const s of ['right', 'left'] as const) for (const [what, p] of [['ладонь', t.hand[s]], ['пальцы', t.finger[s]]] as const) {
        expect(robe(p), `${sex} ${id} ${s}: ${what} на ткани`).toBeGreaterThan(-0.002)
        expect(robe(p), `${sex} ${id} ${s}: ${what} не висит`).toBeLessThan(0.035)
      }
      expect(j.wrist.right[1]).toBeGreaterThan(0)
    }
  })
  test('фигура целиком собирается в одну поверхность без дыр, и это быстро', () => {
    const m = mesher()
    for (const sex of SEXES) for (const id of IDS) {
      const {j} = on(id, sex), {vertices, triangles} = m.run(dress(j, sex), 0.02)
      expect(vertices, id).toBeGreaterThan(900)
      expect(holes(m.index, triangles * 3), `${sex} ${id}`).toBe(0)
      for (let i = 0; i < vertices; i++) expect(m.position[i * 3 + 1]!).toBeGreaterThan(-0.004)
    }
    const {j} = on('qiyam', 'female'), t0 = performance.now()
    for (let i = 0; i < 20; i++) m.run(dress(j, 'female'), 0.024)
    expect((performance.now() - t0) / 20).toBeLessThan(40)
  })
})
