import type {PrayerId, Stage} from '@/content/schema'
import {stateOf} from '@/learn/plan'
import {nextLesson} from '@/progress/next-lesson'
import {xpToday, type Progress} from '@/progress/store'
import {momentOf, type DayTimes, type NextPrayer} from '@/times/next'
import type {Zone} from '@/times/zone'

/** Сура или слова намаза, которые учат наизусть. */
export type Due = {id: string; name: string; of: number; href: string}
/** Что осталось на сегодня. Сделанное с экрана уходит, за пропущенное ничего не говорим. */
export type Plan<L> = {
  next: L | null
  /** Сколько уроков пройдено сегодня. */
  lessons: number
  suras: Due[]; words: Due[]
  /** weak: сколько вопросов с ошибкой. null: повторять нечего или сегодня уже повторяли. */
  review: {weak: number} | null
  /** Цель дня выполнена и повторять наизусть нечего: дальше только по желанию. */
  enough: boolean
}
export function planOf<L extends {id: string; stage: Stage}>({lessons, suras, words}: {lessons: L[]; suras: Due[]; words: Due[]}, p: Progress, today: string): Plan<L> {
  const due = (list: Due[]) => list.filter(s => stateOf(p.learn[s.id], s.of, today).kind === 'due')
  const next = nextLesson(lessons, p), asked = !!p.reviews[today], ayahs = due(suras), lines = due(words)
  const weak = p.weak.filter(q => p.done[q.split('/')[0]!]).length, before = lessons.some(l => p.done[l.id] && p.done[l.id] !== today)
  return {next, lessons: lessons.filter(l => p.done[l.id] === today).length, suras: ayahs, words: lines, review: !asked && (weak || before) ? {weak} : null, enough: xpToday(p, today) >= p.goal && !ayahs.length && !lines.length}
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
/** Статья дня. Шагаем по списку через треть: соседние статьи об одном и том же, а за круг покажутся все. */
export function articleOfDay<A>(list: A[], day: string): A | null {
  const n = list.length
  if (!n) return null
  let step = Math.max(1, Math.round(n * .382))
  while (gcd(step, n) > 1) step++
  return list[((Date.parse(day) / 864e5) * step) % n]!
}

export const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const satisfies readonly PrayerId[]
export type Window = {id: (typeof FIVE)[number]; state: 'came' | 'next' | 'later'}
/** Пять намазов дня: какие уже наступили, какой следующий. */
export const windowsOf = (day: DayTimes, now: Date, zone: Zone, next: Pick<NextPrayer, 'id' | 'date'>): Window[] =>
  FIVE.map(id => ({id, state: momentOf(day, id, zone) <= now.getTime() ? 'came' : id === next.id && day.date === next.date ? 'next' : 'later'}))
