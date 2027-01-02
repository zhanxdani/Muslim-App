import type {Known} from './plan'

/**
 * Шаги занятия. read: прочитать несколько раз, gaps: закрыта половина слов (odd: какая), heart: закрыт весь аят,
 * join: сказать подряд от начала до аята a, review: сказать всю суру и отметить, где сбились.
 */
export type Task = {kind: 'read' | 'heart' | 'join' | 'review'; a: number} | {kind: 'gaps'; a: number; odd: 0 | 1}
/** a: какой аят учат. turn растёт, когда шаг начинают заново. slips: аяты, где сбились в повторении. */
export type Run = {mode: 'learn' | 'review'; a: number; tasks: Task[]; i: number; turn: number; slips: number[]; over: boolean}

/** Сколько раз прочитать аят, прежде чем закрывать слова. */
export const READS = 3
export const steps = (a: number): Task[] => [{kind: 'read', a}, {kind: 'gaps', a, odd: 0}, {kind: 'gaps', a, odd: 1}, {kind: 'heart', a}, ...(a > 1 ? [{kind: 'join' as const, a}] : [])]
/** Какие слова закрыты: номера с нуля. Порядок слов не меняется никогда. */
export const veiled = (t: Task, words: number) => Array.from({length: words}, (_, i) => i).filter(i => (t.kind === 'gaps' ? i % 2 !== t.odd : t.kind === 'heart'))

export const learn = (a: number, warm = 0): Run => ({mode: 'learn', a, tasks: [...(warm ? [{kind: 'join' as const, a: warm}] : []), ...steps(a)], i: 0, turn: 0, slips: [], over: false})
/** С чего начать сегодня: новый аят, в другой день сначала прежние, а выученную суру повторить. */
export function begin(k: Known | undefined, of: number, today: string): Run {
  const n = k?.n ?? 0
  if (n >= of) return {mode: 'review', a: of, tasks: [{kind: 'review', a: of}], i: 0, turn: 0, slips: [], over: false}
  return learn(n + 1, n && k!.day !== today ? n : 0)
}
/** Шаг пройден. marked: аяты, где сбились, пока повторяли всю суру. */
export function next(r: Run, marked: number[] = []): Run {
  const slips = [...new Set([...r.slips, ...marked])].sort((a, b) => a - b)
  const tasks = r.tasks[r.i]!.kind !== 'review' ? r.tasks : [r.tasks[r.i]!, ...[...marked].sort((a, b) => a - b).flatMap((a): Task[] => [{kind: 'read', a}, {kind: 'gaps', a, odd: 0}, {kind: 'heart', a}])]
  const over = r.i + 1 >= tasks.length
  return {...r, slips, tasks, i: over ? r.i : r.i + 1, turn: 0, over}
}
/** Не вышло: весь аят снова закрывают по половинам, а цепочку аятов говорят ещё раз. */
export function redo(r: Run): Run {
  const now = r.tasks[r.i]!
  const back = now.kind === 'heart' ? r.tasks.findLastIndex((t, i) => i < r.i && t.kind === 'gaps' && t.a === now.a && t.odd === 0) : -1
  return back < 0 ? {...r, turn: r.turn + 1} : {...r, i: back, turn: r.turn + 1}
}
