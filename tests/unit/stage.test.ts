import {expect, test} from 'vitest'
import {sunSide} from '@/ramadan/moon'
import {parse} from '@/ui/stage/tone'
import {coast, home, push, resting, still, type Rule} from '@/ui/stage/turn'

/** До тысячных; «минус ноль» считается нулём. */
const round = (n: number) => +n.toFixed(3) + 0
const free: Rule = {free: true, reach: 0, tilt: [0.1, 0.6], level: 0.3}
const held: Rule = {free: false, reach: 0.5, tilt: [-0.3, 0.3], level: 0}

test('цвет страницы читается в любом виде, который отдаёт браузер', () => {
  expect(parse('rgb(255, 0, 128)')!.map(round)).toEqual([1, 0, 0.502])
  expect(parse('rgba(0, 0, 0, 0.5)')).toEqual([0, 0, 0])
  expect(parse('rgb(12 49 64)')!.map(round)).toEqual([0.047, 0.192, 0.251])
  expect(parse('color(srgb 0.5 0.25 1)')).toEqual([0.5, 0.25, 1])
  expect(parse('color(srgb 0.5 0.25 1 / 0.4)')).toEqual([0.5, 0.25, 1])
  expect(parse('#0c3140')!.map(round)).toEqual([0.047, 0.192, 0.251])
})
test('непонятный цвет не ломает модель', () => {
  expect(parse('')).toBeNull()
  expect(parse('var(--нет)')).toBeNull()
  expect(parse('color(display-p3 1 0 0)')).toBeNull()
})

test('солнце светит на луну с той же стороны, что и на рисунке', () => {
  // новолуние: солнце за луной, к нам повёрнута тёмная сторона
  expect(sunSide(0).map(round)).toEqual([0, -1])
  // первая четверть: в северном полушарии светится правая половина
  expect(sunSide(29.530588 / 4).map(round)).toEqual([1, 0])
  // полнолуние: солнце у нас за спиной
  expect(sunSide(29.530588 / 2).map(round)).toEqual([0, 1])
  // последняя четверть: светится левая половина
  expect(sunSide(29.530588 * 0.75).map(round)).toEqual([-1, 0])
})

test('рука не опрокидывает модель: наклон остаётся в своих пределах', () => {
  expect(push(still(0, 0.3), 0, 5, 0.016, free).pitch).toBe(0.6)
  expect(push(still(0, 0.3), 0, -5, 0.016, free).pitch).toBe(0.1)
})
test('свободную модель можно обойти кругом, а закреплённую только покачать', () => {
  expect(push(still(), 4, 0, 0.016, free).yaw).toBe(4)
  expect(push(still(), 4, 0, 0.016, held).yaw).toBe(0.5)
  expect(push(still(), -4, 0, 0.016, held).yaw).toBe(-0.5)
})
test('после руки модель докручивается и останавливается', () => {
  let t = push(still(0, 0.3), 0.2, 0, 0.016, free)
  expect(t.vy).toBeGreaterThan(0)
  const first = coast(t, 0.016, free)
  expect(first.yaw).toBeGreaterThan(t.yaw)
  for (let i = 0; i < 400; i++) t = coast(t, 0.016, free)
  expect(resting(t, free)).toBe(true)
  // свободная остаётся там, куда её докрутили
  expect(t.yaw).toBeGreaterThan(0.25)
})
test('закреплённая модель возвращается на место, наклон выравнивается у любой', () => {
  let t = push(still(), 0.4, 0.2, 0.016, held)
  expect(resting(t, held)).toBe(false)
  for (let i = 0; i < 600; i++) t = coast(t, 0.016, held)
  expect(Math.abs(t.yaw)).toBeLessThan(0.002)
  expect(Math.abs(t.pitch)).toBeLessThan(0.002)
  expect(resting(t, held)).toBe(true)
  let f = push(still(0, 0.3), 0, 0.25, 0.016, free)
  for (let i = 0; i < 600; i++) f = coast(f, 0.016, free)
  expect(Math.abs(f.pitch - 0.3)).toBeLessThan(0.002)
})
test('долгий кадр не разбрасывает модель', () => {
  const t = coast({yaw: 0, pitch: 0, vy: 40, vp: 0}, 2, held)
  expect(Math.abs(t.yaw)).toBeLessThanOrEqual(0.5)
  expect(Number.isFinite(coast({yaw: 0, pitch: 0.3, vy: 1e6, vp: 0}, 10, free).yaw)).toBe(true)
})
test('модель возвращается к лучшей стороне кратчайшим путём', () => {
  let t = still(Math.PI * 4 + 0.6, 0.3)
  const first = home(t, 0.016)
  expect(Math.abs(first.yaw)).toBeLessThan(0.6)
  for (let i = 0; i < 200; i++) t = home(t, 0.016)
  expect(Math.abs(t.yaw)).toBeLessThan(0.002)
  // к ближайшему, а не через весь круг
  expect(home(still(-Math.PI * 2 + 0.4, 0), 0.016).yaw).toBeGreaterThan(0)
})
