import {expect, test} from 'vitest'
import {trail} from '@/ui/scene/trail'

for (const n of [1, 2, 7, 8, 12, 13, 24])
  test(`дорога из ${n} остановок: всё внутри, никто не наезжает`, () => {
    const {narrow, wide} = trail(n)
    for (const [kind, way, w, h] of [['телефон', narrow, 326, 116], ['компьютер', wide, 1040, 208]] as const) {
      expect(way.points, kind).toHaveLength(n)
      for (const p of way.points) { expect(p.x).toBeGreaterThanOrEqual(12); expect(p.x).toBeLessThanOrEqual(88); expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(way.rows) }
      for (const [i, a] of way.points.entries()) for (const b of way.points.slice(i + 1)) expect(Math.hypot(((a.x - b.x) * w) / 100, (a.y - b.y) * h), `${kind} ${i}`).toBeGreaterThan(90)
      expect(way.d.match(/C/g)!.length).toBe(n)
      expect(way.d).not.toContain('NaN')
    }
  })
test('подпись на телефоне стоит с той стороны, где больше места', () => {
  for (const p of trail(13).narrow.points) expect(p.side).toBe(p.x > 50 ? 'left' : 'right')
})
test('на широком экране дорога идёт змейкой', () => {
  const x = trail(8).wide.points.map(p => p.x)
  expect(x.slice(0, 4)).toEqual([...x.slice(0, 4)].sort((a, b) => a - b))
  expect(x.slice(4)).toEqual([...x.slice(4)].sort((a, b) => b - a))
})
