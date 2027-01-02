import type {Progress} from '@/progress/store'
import {addDays} from '@/progress/streak'

/** Через сколько дней выученная сура приходит снова. Вспомнили: следующий срок, сбились: опять завтра. */
export const GAPS = [1, 3, 7, 14, 30, 60] as const
/** n: сколько аятов выучено с начала суры, step: какой срок идёт, day: когда занимались в последний раз. */
export type Known = Progress['learn'][string]
export type State = {kind: 'new'} | {kind: 'part'; n: number} | {kind: 'due'} | {kind: 'rest'; days: number}

/** Сколько дней до повторения. Если часы телефона уходили вперёд, считаем от сегодня. */
const left = (k: Known, today: string) => { const from = k.day > today ? today : k.day; return Math.round((Date.parse(addDays(from, GAPS[k.step] ?? 1)) - Date.parse(today)) / 864e5) }
export function stateOf(k: Known | undefined, of: number, today: string): State {
  if (!k?.n) return {kind: 'new'}
  if (k.n < of) return {kind: 'part', n: k.n}
  const days = left(k, today)
  return days > 0 ? {kind: 'rest', days} : {kind: 'due'}
}
/** Что учат: номер суры или слова намаза («sana»). */
export type Piece = number | string
const put = (p: Progress, id: Piece, k: Known): Progress => ({...p, learn: {...p.learn, [id]: k}})

/** Выучен аят a. Ни опыта, ни дня в серии за это нет: чтение Корана не игра. */
export function learnAyah(p: Progress, id: Piece, a: number, today: string): Progress {
  const was = p.learn[id]
  return was && was.n >= a ? p : put(p, id, {n: a, step: 0, day: today})
}
/** Суру повторили целиком. Раньше срока повторять можно, но срок от этого не растёт. */
export function recall(p: Progress, id: Piece, clean: boolean, today: string): Progress {
  const k = p.learn[id]
  if (!k) return p
  if (!clean) return put(p, id, {...k, step: 0, day: today})
  if (k.day > today) return put(p, id, {...k, day: today})
  return left(k, today) > 0 ? p : put(p, id, {...k, step: Math.min(k.step + 1, GAPS.length - 1), day: today})
}
