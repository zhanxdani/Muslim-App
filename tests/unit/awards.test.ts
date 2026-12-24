import {describe, expect, it} from 'vitest'
import {AWARDS, awardsOf, freshAwards} from '../../src/progress/awards'
import {bestStreak, week} from '../../src/progress/streak'
import {emptyProgress, type Progress} from '../../src/progress/store'

const days = (n: number, from = 1) => Array.from({length: n}, (_, i) => `2026-11-${String(from + i).padStart(2, '0')}`)
const done = (n: number) => Object.fromEntries(Array.from({length: n}, (_, i) => [`l${i}`, '2026-11-01']))
describe('награды', () => {
  it('считаются по пройденному, хранить их не нужно', () => {
    expect(awardsOf(emptyProgress)).toEqual([])
    expect(awardsOf({...emptyProgress, done: done(1)})).toEqual(['first'])
    expect(awardsOf({...emptyProgress, done: done(10), tests: {faith: '2026-11-02'}, days: days(7), reviews: {'2026-11-03': 5}})).toEqual(['first', 'ten', 'faith', 'week', 'review'])
    expect(awardsOf({...emptyProgress, days: days(30)})).toEqual(['week', 'month'])
  })
  it('за намаз, пост и чтение Корана наград нет', () => {
    const p: Progress = {...emptyProgress, prayers: {'2026-11-01': ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']}, fasts: {'2026-11-01': 'kept'}, marks: ['2:255'], reading: '2:255'}
    expect(awardsOf(p)).toEqual([])
    expect(AWARDS).toHaveLength(11)
  })
  it('новые видны сразу после урока', () => {
    const was = {...emptyProgress, done: done(9)}
    expect(freshAwards(was, {...was, done: done(10)})).toEqual(['ten'])
  })
})
describe('дни', () => {
  it('лучшая серия остаётся, даже если сейчас серия прервалась', () => {
    expect(bestStreak([...days(8), '2026-11-20'])).toBe(8)
    expect(bestStreak([])).toBe(0)
    // один пропуск за неделю прощается, как и в самой серии
    expect(bestStreak(['2026-11-01', '2026-11-02', '2026-11-04', '2026-11-05'])).toBe(4)
  })
  it('неделя с понедельника: какие дни с учёбой, какой сегодня', () => {
    const w = week(['2026-12-21', '2026-12-23'], '2026-12-24')
    expect(w.map(d => d.day)).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27'])
    expect(w.map(d => d.on)).toEqual([true, false, true, false, false, false, false])
    expect(w.findIndex(d => d.today)).toBe(3)
    expect(week([], '2026-12-27')[0]!.day).toBe('2026-12-21')
  })
})
