'use client'
import {useSyncExternalStore} from 'react'
import * as z from 'zod/mini'
import type {PrayerId, Stage} from '@/content/schema'
import {sortPlaces} from '@/quran/place'
import {KEY} from './boot'

export type Look = 'playful' | 'calm'
const BROKEN = 'put.broken'
export const TIMES = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
export type TimeId = (typeof TIMES)[number]

const day = z.iso.date(), whole = z.int().check(z.nonnegative())
/** Сура и аят: «2:255». */
const place = z.string().check(z.regex(/^([1-9]|[1-9]\d|10\d|11[0-4]):[1-9]\d{0,2}$/))
const Progress = z.object({
  v: z.literal(1),
  done: z.record(z.string(), day),
  tests: z.record(z.string(), day),
  /** На какой карточке остановились, если урок не закончен. */
  at: z.record(z.string(), whole),
  xp: whole,
  days: z.array(day),
  prayers: z.record(day, z.array(z.enum(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr']))),
  look: z.enum(['playful', 'calm']),
  sex: z.nullable(z.enum(['male', 'female'])),
  start: z.nullable(z.enum(['curious', 'new', 'refresh'])),
  /** Первый запуск пройден или пропущен. */
  met: z.boolean(),
  cityId: z.nullable(z.int()),
  fix: z.partialRecord(z.enum(TIMES), z.int().check(z.minimum(-60), z.maximum(60))),
  scale: z.union([z.literal(1), z.literal(1.15), z.literal(1.3)]),
  /** Коран: где остановились, закладки и размер букв от 0 до 4. */
  reading: z.nullable(place),
  marks: z.array(place),
  ayahSize: z.int().check(z.minimum(0), z.maximum(4)),
  /** Рамадан: каким был день поста. */
  fasts: z.record(day, z.enum(['kept', 'missed'])),
  /** Поправка к числу пропущенных дней: прошлые годы прибавляют, восполненные дни убавляют. */
  debt: z.int(),
})
export type Progress = z.infer<typeof Progress>
export const emptyProgress: Progress = {v: 1, done: {}, tests: {}, at: {}, xp: 0, days: [], prayers: {}, look: 'playful', sex: null, start: null, met: false, cityId: null, fix: {}, scale: 1, reading: null, marks: [], ayahSize: 1, fasts: {}, debt: 0}

const studied = (p: Progress, today: string) => (p.days.includes(today) ? p.days : [...p.days, today])
const without = <T>(r: Record<string, T>, key: string) => { const {[key]: _, ...rest} = r; return rest }

export const saveSpot = (p: Progress, id: string, card: number): Progress => ({...p, at: {...p.at, [id]: card}})
export function completeLesson(p: Progress, id: string, today: string): Progress {
  const next = {...p, at: without(p.at, id), days: studied(p, today)}
  return p.done[id] ? next : {...next, done: {...p.done, [id]: today}, xp: p.xp + 10}
}
export function passTest(p: Progress, stage: Stage, right: number, today: string): Progress {
  const next = {...p, days: studied(p, today)}
  return right < 8 || p.tests[stage] ? next : {...next, tests: {...p.tests, [stage]: today}, xp: p.xp + 30}
}
export function togglePrayer(p: Progress, date: string, id: PrayerId, prayerXp: boolean): Progress {
  const was = p.prayers[date] ?? [], on = !was.includes(id)
  const now = on ? [...was, id] : was.filter(x => x !== id)
  return {...p, prayers: now.length ? {...p.prayers, [date]: now} : without(p.prayers, date), xp: prayerXp ? Math.max(0, p.xp + (on ? 2 : -2)) : p.xp}
}
export const toggleMark = (p: Progress, at: string): Progress => ({...p, marks: p.marks.includes(at) ? p.marks.filter(x => x !== at) : sortPlaces([...p.marks, at])})
const missed = (p: Progress) => Object.values(p.fasts).filter(x => x === 'missed').length
/** Сколько дней поста осталось восполнить. */
export const owed = (p: Progress) => Math.max(0, missed(p) + p.debt)
export const setOwed = (p: Progress, n: number): Progress => ({...p, debt: Math.max(0, Math.min(9999, Math.round(n) || 0)) - missed(p)})
export const addDebt = (p: Progress, n: number) => setOwed(p, owed(p) + n)
/** За пост нет ни очков, ни серии дней. Повторная отметка пропуска не прибавляет день дважды. */
export function markFast(p: Progress, date: string, was: 'kept' | 'missed' | null): Progress {
  const next = {...p, fasts: was ? {...p.fasts, [date]: was} : without(p.fasts, date)}
  return {...next, debt: Math.max(next.debt, -missed(next)) || 0}
}
export const level = (done: number) => (done >= 30 ? 'knows' : done >= 7 ? 'student' : 'curious')

export const exportProgress = (p: Progress) => JSON.stringify(p)
type Raw = Record<string, unknown>
const isRaw = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x)
/** Чужой или повреждённый файл не принимается целиком. Полей, которых ещё не было, когда его сохраняли, может не быть. */
export function importProgress(s: string): Progress | null {
  try {
    const raw: unknown = JSON.parse(s)
    return isRaw(raw) && raw.v === 1 && isRaw(raw.done) ? (Progress.safeParse({...emptyProgress, ...raw}).data ?? null) : null
  } catch { return null }
}

/**
 * Разбирает запись по полям. Непонятное не прячет остальное: оно ложится в lost и при сохранении возвращается на место.
 * Так старая вкладка не портит запись, которую сделала новая версия.
 */
function sift(raw: Raw): {p: Progress; lost: Raw} {
  const p: Raw = {...emptyProgress}, lost: Raw = {}
  for (const [key, value] of Object.entries(raw)) {
    const field = key in emptyProgress ? Progress.shape[key as keyof Progress] : null
    const good = (x: unknown) => field!.safeParse(x).success
    if (field && good(value)) p[key] = value
    else if (field && Array.isArray(value) && Array.isArray(p[key])) { p[key] = value.filter(x => good([x])); lost[key] = value.filter(x => !good([x])) }
    else if (field && isRaw(value) && isRaw(p[key])) {
      const parts = Object.entries(value)
      p[key] = Object.fromEntries(parts.filter(([k, v]) => good({[k]: v})))
      lost[key] = Object.fromEntries(parts.filter(([k, v]) => !good({[k]: v})))
    } else lost[key] = value
  }
  return {p: p as Progress, lost}
}
function join(p: Progress, was: Progress, lost: Raw): Raw {
  const now: Raw = {...p}
  for (const [key, value] of Object.entries(lost)) {
    if (!(key in now)) now[key] = value
    else if (Array.isArray(value) && Array.isArray(now[key])) now[key] = [...value, ...(now[key] as unknown[])]
    else if (isRaw(value) && isRaw(now[key])) now[key] = {...value, ...(now[key] as Raw)}
    else if (now[key] === was[key as keyof Progress]) now[key] = value
  }
  return now
}

/* Хранение. Если браузер запрещает хранилище, прогресс живёт в памяти вкладки. */
let state: Progress | null = null
const listeners = new Set<() => void>()

function read(): {p: Progress; lost: Raw} {
  const mine = {p: state ?? emptyProgress, lost: {}}
  let text: string | null
  try { text = localStorage.getItem(KEY) } catch { return mine }
  if (text === null) return mine
  try {
    const raw: unknown = JSON.parse(text)
    if (isRaw(raw)) return sift(raw)
  } catch { /* оборванная запись */ }
  try { localStorage.setItem(BROKEN, text) } catch { /* места нет: старая запись остаётся до первого сохранения */ }
  return mine
}
function show(p: Progress) {
  state = p
  document.documentElement.dataset.look = p.look
  document.documentElement.style.setProperty('--scale', String(p.scale))
  if (p.met) delete document.documentElement.dataset.new
  listeners.forEach(f => f())
}
const snapshot = () => (state ??= read().p)
export function updateProgress(f: (p: Progress) => Progress) {
  const {p: was, lost} = read(), p = f(was)
  try { localStorage.setItem(KEY, JSON.stringify(join(p, was, lost))) } catch { /* см. выше */ }
  show(p)
}
/** Прогресс изменили в соседней вкладке. */
const other = (e: StorageEvent) => { if (e.key === KEY) show(read().p) }
function subscribe(f: () => void) {
  if (!listeners.size) addEventListener('storage', other)
  listeners.add(f)
  return () => { listeners.delete(f); if (!listeners.size) removeEventListener('storage', other) }
}
export const useProgress = (): [Progress, typeof updateProgress] => [useSyncExternalStore(subscribe, snapshot, () => emptyProgress), updateProgress]

/** false, пока страница собрана заранее и прогресс человека ещё не прочитан. */
export const useReady = () => useSyncExternalStore(() => () => {}, () => true, () => false)
