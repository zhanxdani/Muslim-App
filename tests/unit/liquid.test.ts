import {describe, expect, it} from 'vitest'
import {flow} from '../../src/ui/move/liquid'

const ends = (f: {x: number; sx: number}, w: number) => [f.x, f.x + f.sx * w] as const
describe('капля перетекает с места на место', () => {
  const from = {x: 0, w: 60}, to = {x: 180, w: 60}, {frames, ms} = flow(from, to)
  it('начинает там, где была, и встаёт точно на новое место', () => {
    expect(ends(frames[0]!, 60)).toEqual([-180, -120]) // место считается от новой вкладки
    expect(frames.at(-1)).toEqual({x: 0, y: 0, sx: 1, sy: 1})
  })
  it('по дороге вытягивается и становится тоньше, но не рвётся', () => {
    const wide = Math.max(...frames.map(f => f.sx)), thin = Math.min(...frames.map(f => f.sy))
    expect(wide).toBeGreaterThan(1.3)
    expect(wide).toBeLessThan(3)
    expect(thin).toBeLessThan(0.95)
    expect(thin).toBeGreaterThan(0.65)
    for (const f of frames) expect(f.sx).toBeGreaterThan(0.8)
  })
  it('перёд идёт раньше хвоста', () => {
    const [left, right] = ends(frames[Math.round(frames.length * 0.2)]!, 60)
    expect(right - -120).toBeGreaterThan(left - -180)
  })
  it('влево так же, как вправо', () => {
    const back = flow(to, from).frames
    expect(back.length).toBe(frames.length)
    back.forEach((f, i) => { const [l, r] = ends(f, 60), [a, b] = ends(frames[i]!, 60); expect(l).toBeCloseTo(-b + 60, 5); expect(r).toBeCloseTo(-a + 60, 5) })
  })
  it('успевает за полсекунды с небольшим', () => {
    expect(ms).toBeGreaterThan(250)
    expect(ms).toBeLessThanOrEqual(700)
  })
  it('меняет ширину и строку', () => {
    const {frames} = flow({x: 10, w: 40, y: 50}, {x: 10, w: 120, y: 0})
    expect(frames[0]).toMatchObject({x: 0, y: 50})
    expect(frames[0]!.sx).toBeCloseTo(1 / 3)
    expect(frames.at(-1)).toEqual({x: 0, y: 0, sx: 1, sy: 1})
  })
})
