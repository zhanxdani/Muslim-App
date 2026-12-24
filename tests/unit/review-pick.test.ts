import {expect, it} from 'vitest'
import {emptyProgress} from '../../src/progress/store'
import {pickReview} from '../../src/progress/review-pick'

const all = ['a', 'b', 'c'].flatMap(lesson => [1, 2, 3, 4].map(n => ({id: `${lesson}/q${n}`, lesson})))
const p = {...emptyProgress, done: {a: '2026-12-20', b: '2026-12-21'}}
it('только вопросы пройденных уроков, пять разных', () => {
  const got = pickReview(all, p, 'x')
  expect(got).toHaveLength(5)
  expect(new Set(got.map(q => q.id)).size).toBe(5)
  expect(got.every(q => q.lesson !== 'c')).toBe(true)
})
it('сначала те, где была ошибка', () => {
  const got = pickReview(all, {...p, weak: ['b/q3', 'a/q1', 'c/q1']}, 'x').map(q => q.id)
  expect(got.slice(0, 2).sort()).toEqual(['a/q1', 'b/q3'])
  expect(got).not.toContain('c/q1')
})
it('в другой раз вопросы другие, в тот же раз такие же', () => {
  const ids = (seed: string) => pickReview(all, p, seed).map(q => q.id).join()
  expect(ids('2026-12-24/0')).toBe(ids('2026-12-24/0'))
  expect(new Set(['1', '2', '3', '4', '5'].map(ids)).size).toBeGreaterThan(2)
})
it('пройденных уроков нет: повторять нечего', () => expect(pickReview(all, emptyProgress, 'x')).toEqual([]))
