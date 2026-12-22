import {describe, expect, it} from 'vitest'
import {forest, peak, smooth} from '@/ui/scene/shape'

const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
const ends = (d: string) => { const n = numbers(d), out: [number, number][] = []; for (let i = 0; i + 1 < n.length; i += 2) out.push([n[i]!, n[i + 1]!]); return out }

describe('плавные линии', () => {
  it('линия проходит через первую и последнюю точку и не содержит прямых отрезков', () => {
    const d = smooth([[0, 10], [50, 0], [100, 30], [150, 5]])
    expect(ends(d)[0]).toEqual([0, 10])
    expect(ends(d).at(-1)).toEqual([150, 5])
    expect(d).not.toMatch(/[LlHhVv]/)
    expect(d.match(/C/g)).toHaveLength(3)
  })
  it('гора: выше вершины ничего нет, подножие стоит там, где просили, снег не спускается к земле', () => {
    const p = peak({x: 300, top: 100, left: 160, right: 140, base: 400, snow: 0.6}), body = ends(p.body), snow = ends(p.snow)
    expect(Math.min(...body.map(q => q[1]))).toBeGreaterThanOrEqual(97) // опорные точки кривой могут стоять чуть выше самой кривой
    expect(body.some(q => q[0] === 300 && q[1] === 100)).toBe(true)
    expect(body[0]).toEqual([140, 400])
    expect(body.at(-1)).toEqual([440, 400])
    expect(Math.max(...snow.map(q => q[1]))).toBeLessThan(290)
  })
  it('соседние горы не близнецы', () => {
    const at = {x: 300, top: 100, left: 160, right: 140, base: 400}
    expect(peak({...at, seed: 1}).body).not.toBe(peak({...at, seed: 2}).body)
    expect(peak({...at, seed: 2}).body).toBe(peak({...at, seed: 2}).body)
  })
  it('лес каждый раз одинаковый, иначе страница не совпадёт со сборкой', () => {
    const a = forest({from: 0, to: 400, y: 100, tall: 30, seed: 3})
    expect(forest({from: 0, to: 400, y: 100, tall: 30, seed: 3})).toBe(a)
    expect(forest({from: 0, to: 400, y: 100, tall: 30, seed: 4})).not.toBe(a)
    expect(a).not.toContain('NaN')
  })
})
