import {t} from '@/i18n/ru'
import {stateOf, type Known} from '@/learn/plan'

/** Что написать под названием суры или слов намаза. Ничего не подгоняет: сроки это подсказка, а не долг. */
export function told(k: Known | undefined, of: number, today: string) {
  const s = stateOf(k, of, today), l = t.learn
  return s.kind === 'new' ? null : s.kind === 'part' ? l.part(s.n, of) : s.kind === 'due' ? l.due : l.rest(s.days)
}
