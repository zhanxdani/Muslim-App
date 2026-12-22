import {expect, test} from 'vitest'
import {nextLesson} from '@/progress/next-lesson'
import {emptyProgress as p0} from '@/progress/store'

const lessons = [{id: 'purity-01', stage: 'purity'}, {id: 'purity-02', stage: 'purity'}, {id: 'prayer-01', stage: 'prayer'}] as const
const next = (p: object) => nextLesson([...lessons], {...p0, ...p})?.id
test('первый непройденный урок', () => {
  expect(next({})).toBe('purity-01')
  expect(next({done: {'purity-01': '2026-12-22'}})).toBe('purity-02')
})
test('кто укрепляет основы, начинает с намаза, а потом возвращается к пропущенному', () => {
  expect(next({start: 'refresh'})).toBe('prayer-01')
  expect(next({start: 'refresh', done: {'prayer-01': '2026-12-22'}})).toBe('purity-01')
})
test('начатый урок важнее следующего по порядку', () => expect(next({at: {'purity-02': 2}})).toBe('purity-02'))
test('всё пройдено: предлагать нечего', () => {
  expect(next({done: {'purity-01': 'x', 'purity-02': 'x', 'prayer-01': 'x'}})).toBeUndefined()
})
