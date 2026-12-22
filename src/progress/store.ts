'use client'
import {useSyncExternalStore} from 'react'
import * as z from 'zod/mini'
import type {PrayerId, Stage} from '@/content/schema'

export type Look = 'playful' | 'calm'
const KEY = 'put.v1', BROKEN = 'put.broken'
export const TIMES = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
export type TimeId = (typeof TIMES)[number]

const day = z.iso.date(), whole = z.int().check(z.nonnegative())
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
})
export type Progress = z.infer<typeof Progress>
export const emptyProgress: Progress = {v: 1, done: {}, tests: {}, at: {}, xp: 0, days: [], prayers: {}, look: 'playful', sex: null, start: null, met: false, cityId: null, fix: {}, scale: 1}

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
export const level = (done: number) => (done >= 30 ? 'knows' : done >= 7 ? 'student' : 'curious')

export const exportProgress = (p: Progress) => JSON.stringify(p)
export function importProgress(s: string): Progress | null {
  try { return Progress.safeParse(JSON.parse(s)).data ?? null } catch { return null }
}

/* Хранение. Если браузер запрещает хранилище, прогресс живёт в памяти вкладки. */
let state: Progress | null = null
const listeners = new Set<() => void>()

function read(): Progress {
  let raw: string | null
  try { raw = localStorage.getItem(KEY) } catch { return state ?? emptyProgress }
  if (raw === null) return state ?? emptyProgress
  let p: Progress | null = null
  try { p = importProgress(JSON.stringify({...emptyProgress, ...JSON.parse(raw)})) } catch { /* битая запись */ }
  if (p) return p
  try { localStorage.setItem(BROKEN, raw) } catch { /* места нет: старая запись остаётся до первого сохранения */ }
  return state ?? emptyProgress
}
function show(p: Progress) {
  state = p
  document.documentElement.dataset.look = p.look
  document.documentElement.style.setProperty('--scale', String(p.scale))
  listeners.forEach(f => f())
}
const snapshot = () => (state ??= read())
export function updateProgress(f: (p: Progress) => Progress) {
  const p = f(read())
  try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* см. выше */ }
  show(p)
}
/** Прогресс изменили в соседней вкладке. */
const other = (e: StorageEvent) => { if (e.key === KEY) show(read()) }
function subscribe(f: () => void) {
  if (!listeners.size) addEventListener('storage', other)
  listeners.add(f)
  return () => { listeners.delete(f); if (!listeners.size) removeEventListener('storage', other) }
}
export const useProgress = (): [Progress, typeof updateProgress] => [useSyncExternalStore(subscribe, snapshot, () => emptyProgress), updateProgress]

/** false, пока страница собрана заранее и прогресс человека ещё не прочитан. */
export const useReady = () => useSyncExternalStore(() => () => {}, () => true, () => false)

/** Ставит вид и размер текста до первой отрисовки, чтобы экран не мигал. */
export const bootScript = `try{var p=JSON.parse(localStorage.getItem('${KEY}'))||{},h=document.documentElement;if(p.look==='calm')h.dataset.look='calm';if(p.scale)h.style.setProperty('--scale',+p.scale||1)}catch(e){}`
