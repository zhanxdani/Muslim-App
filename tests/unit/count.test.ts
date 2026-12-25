import {describe, expect, it} from 'vitest'
import {countAt} from '../../src/ui/counting'

describe('число, которое досчитывает до итога', () => {
  it('начинает с нуля и приходит ровно к итогу', () => {
    expect(countAt(25, 0, 700)).toBe(0)
    expect(countAt(25, 700, 700)).toBe(25)
    expect(countAt(25, 5000, 700)).toBe(25)
  })
  it('по пути только растёт и остаётся целым', () => {
    let last = 0
    for (let ms = 0; ms <= 700; ms += 35) { const n = countAt(25, ms, 700); expect(Number.isInteger(n)).toBe(true); expect(n).toBeGreaterThanOrEqual(last); last = n }
  })
  it('сначала идёт быстро, к концу замедляется', () => {
    expect(countAt(100, 350, 700)).toBeGreaterThan(60)
  })
  it('без времени на счёт сразу показывает итог', () => {
    expect(countAt(25, 0, 0)).toBe(25)
  })
})
