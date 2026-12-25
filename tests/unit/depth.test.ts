import {expect, test} from 'vitest'
import {lean, tilt} from '@/ui/scene/depth'

test('мышь: левый край экрана даёт −1, середина 0, правый край 1', () => {
  expect(lean(0, 1000)).toBe(-1)
  expect(lean(500, 1000)).toBe(0)
  expect(lean(1000, 1000)).toBe(1)
  expect(lean(1400, 1000)).toBe(1)
  expect(lean(10, 0)).toBe(0)
})
test('наклон телефона считается от того, как его держали вначале, и не уходит дальше края', () => {
  expect(tilt(12, 12)).toBe(0)
  expect(tilt(21, 12)).toBeCloseTo(.5)
  expect(tilt(-60, 0)).toBe(-1)
  expect(tilt(90, 0)).toBe(1)
})
