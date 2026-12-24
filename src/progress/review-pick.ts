import type {Progress} from './store'

/** Порядок, который зависит только от seed: в тот же раз вопросы те же, в другой раз другие. */
function order(seed: string, id: string) {
  let h = 2166136261
  for (const c of `${seed}|${id}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h ^= h >>> 15
  return Math.imul(h, 2246822519) >>> 0
}
/** Пять вопросов из пройденных уроков. Сначала те, где была ошибка. */
export function pickReview<Q extends {id: string; lesson: string}>(all: Q[], p: Progress, seed: string, n = 5): Q[] {
  const weak = new Set(p.weak)
  return all.filter(q => p.done[q.lesson]).map(q => ({q, k: order(seed, q.id)})).sort((a, b) => Number(weak.has(b.q.id)) - Number(weak.has(a.q.id)) || a.k - b.k).slice(0, n).map(x => x.q)
}
