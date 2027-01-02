import {emptyProgress, xpEarned, type Progress} from '@/progress/store'
import {sortPlaces} from '@/quran/place'

/** Это остаётся на устройстве и в аккаунт не попадает: город обещано не передавать, а размер букв у каждого экрана свой. */
export const DEVICE = ['cityId', 'fix', 'method', 'asr', 'scale', 'ayahSize', 'lang'] as const
export type Shared = Omit<Progress, (typeof DEVICE)[number]>
export const shared = (p: Progress): Shared => { const {cityId: _c, fix: _f, method: _m, asr: _h, scale: _s, ayahSize: _a, lang: _l, ...rest} = p; return rest }

const sorted = (_: string, x: unknown) => (typeof x === 'object' && x !== null && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x)
export const same = (a: unknown, b: unknown) => JSON.stringify(a, sorted) === JSON.stringify(b, sorted)

type Dict<T> = Record<string, T>
/** Что менял один, берём у него. Если меняли оба, решает both. undefined значит «этого нет». */
const pick = <T>(was: T, mine: T, theirs: T, both: () => T) => (same(mine, was) ? theirs : same(theirs, was) ? mine : both())
function byKey<T>(was: Dict<T>, mine: Dict<T>, theirs: Dict<T>, both: (w: T | undefined, m: T | undefined, t: T | undefined) => T | undefined): Dict<T> {
  const keys = [...new Set([...Object.keys(theirs), ...Object.keys(mine)])].sort()
  return Object.fromEntries(keys.flatMap(k => { const x = pick(was[k], mine[k], theirs[k], () => both(was[k], mine[k], theirs[k])); return x === undefined ? [] : [[k, x] as [string, T]] }))
}
const set = <T>(was: T[], mine: T[], theirs: T[]) => [...new Set([...theirs, ...mine])].filter(x => (mine.includes(x) === was.includes(x) ? theirs : mine).includes(x))
/** Кто выучил больше, тот и прав. Поровну: берём позднее повторение, а в один день то, после которого срок короче. */
const further = (_: unknown, m?: Shared['learn'][string], t?: Shared['learn'][string]) => (!m ? t : !t ? m : m.n !== t.n ? (m.n > t.n ? m : t) : m.day !== t.day ? (m.day > t.day ? m : t) : m.step < t.step ? m : t)
const earliest = (_: unknown, m?: string, t?: string) => (!m ? t : !t || m < t ? m : t)

/**
 * Складывает прогресс с двух устройств. base: каким он был, когда они сходились в прошлый раз; null, если устройство входит впервые.
 * Пройденное не пропадает никогда, снятые отметки не возвращаются.
 */
export function merge(base: Shared | null, mine: Shared, theirs: Shared): Shared {
  // запись прошлой встречи могла сделать старая версия: полей, которых она не знала, в ней нет
  const was = {...shared(emptyProgress), ...base}
  const one = <K extends keyof Shared>(k: K) => pick(was[k], mine[k], theirs[k], () => (base ? mine[k] : theirs[k]))
  const done = byKey({}, mine.done, theirs.done, earliest), fasts = byKey(was.fasts, mine.fasts, theirs.fasts, (_, m, t) => m ?? t)
  // урок закончили на одном из устройств: место, где остановились, больше не нужно
  const over = (id: string) => !!done[id] && !(mine.done[id] && theirs.done[id])
  const at = Object.fromEntries(Object.entries(byKey(was.at, mine.at, theirs.at, (_, m = 0, t = 0) => Math.max(m, t))).filter(([id]) => !over(id)))
  const debt = pick(was.debt, mine.debt, theirs.debt, () => (base ? mine.debt + theirs.debt - was.debt : Math.max(mine.debt, theirs.debt)))
  const now: Shared = {
    v: 1, met: mine.met || theirs.met, done, at, fasts,
    tests: byKey({}, mine.tests, theirs.tests, earliest),
    days: [...new Set([...mine.days, ...theirs.days])].sort(),
    prayers: byKey(was.prayers, mine.prayers, theirs.prayers, (w = [], m = [], t = []) => { const x = set(w, m, t).sort(); return x.length ? x : undefined }),
    marks: pick(was.marks, mine.marks, theirs.marks, () => sortPlaces(set(was.marks, mine.marks, theirs.marks))),
    weak: pick(was.weak, mine.weak, theirs.weak, () => set(was.weak, mine.weak, theirs.weak).sort()),
    reviews: byKey(was.reviews, mine.reviews, theirs.reviews, (w = 0, m = 0, t = 0) => (base ? m + t - w : Math.max(m, t))),
    learn: byKey(was.learn, mine.learn, theirs.learn, further),
    debt: Math.max(debt, -Object.values(fasts).filter(x => x === 'missed').length) || 0,
    look: one('look'), sex: one('sex'), start: one('start'), reading: one('reading'), goal: one('goal'), zakat: one('zakat'), xp: 0,
  }
  return {...now, xp: Math.max(mine.xp, theirs.xp, xpEarned({...emptyProgress, ...now}))}
}
