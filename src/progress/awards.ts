import {STAGES} from '@/content/stages'
import type {Progress} from './store'
import {bestStreak} from './streak'

/** Награды только за учёбу. За намаз, пост и чтение Корана их нет: это поклонение, а не игра. */
export const AWARDS = ['first', 'ten', 'thirty', ...STAGES, 'week', 'month', 'review'] as const
export type Award = (typeof AWARDS)[number]

const lessons = (n: number) => (p: Progress) => Object.keys(p.done).length >= n
const run = (n: number) => (p: Progress) => bestStreak(p.days) >= n
const EARNED: Partial<Record<Award, (p: Progress) => boolean>> = {
  first: lessons(1), ten: lessons(10), thirty: lessons(30), week: run(7), month: run(30),
  review: p => Object.values(p.reviews).reduce((a, b) => a + b, 0) >= 5,
}
/** Награды выводятся из пройденного, отдельно их не хранят. */
export const awardsOf = (p: Progress): Award[] => AWARDS.filter(a => (EARNED[a] ? EARNED[a](p) : !!p.tests[a]))
export const freshAwards = (was: Progress, now: Progress) => { const had = awardsOf(was); return awardsOf(now).filter(a => !had.includes(a)) }
