import {expect, test} from 'vitest'
import {beadAt, beadsSeen, big} from '@/dua/beads'

test('бусины висят по обе стороны просвета и не наезжают друг на друга', () => {
  for (const at of [0, 1, 32, 33, 50]) {
    const s = beadsSeen(at, 100).map(i => ({i, x: beadAt(i, at)})).sort((a, b) => a.x - b.x)
    for (const {i, x} of s) expect(x > 0, `${i} при ${at}`).toBe(i < at)
    for (let k = 1; k < s.length; k++) expect(s[k]!.x - s[k - 1]!.x).toBeGreaterThanOrEqual(33)
  }
})
test('касание переносит через просвет одну бусину, ближнюю', () => {
  const side = (at: number) => beadsSeen(at, 33).filter(i => beadAt(i, at) > 0)
  expect(side(0)).toEqual([])
  expect(side(1)).toEqual([0])
  expect(side(3)).toEqual([0, 1, 2])
  expect(beadAt(4, 4)).toBe(-beadAt(3, 4))
})
test('круг заканчивает большая бусина, на счёт до трёх и до ста её тоже хватает', () => {
  expect([0, 31, 32, 33, 65, 98].map(big)).toEqual([false, false, true, false, true, true])
  expect(beadsSeen(0, 3)).toEqual([0, 1, 2])
  expect(beadsSeen(50, Infinity).length).toBeLessThan(26)
})
