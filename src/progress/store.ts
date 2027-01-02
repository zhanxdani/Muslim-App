'use client'
import {ASRS, METHODS} from '@/times/calc'
import {useSyncExternalStore} from 'react'
import * as z from 'zod/mini'
import type {PrayerId, Stage} from '@/content/schema'
import {sortPlaces} from '@/quran/place'
import {KEY} from './boot'

export type Look = 'playful' | 'calm'
const BROKEN = 'put.broken'
/** Каким прогресс был при последней встрече с аккаунтом. */
export const BASE = 'put.base'
export const TIMES = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
export type TimeId = (typeof TIMES)[number]

/** Раньше этого дня нисаб не набирали: такая дата в файле испорчена. */
export const FIRST = '1950-01-01'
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
  /** Выбранный язык сайта. null: человек не выбирал, остаётся та сборка, которую он открыл. */
  lang: z.nullable(z.enum(['ru', 'ky'])),
  start: z.nullable(z.enum(['curious', 'new', 'refresh'])),
  /** Первый запуск пройден или пропущен. */
  met: z.boolean(),
  cityId: z.nullable(z.int()),
  fix: z.partialRecord(z.enum(TIMES), z.int().check(z.minimum(-60), z.maximum(60))),
  /** Чьим способом считать время намаза (auto: по стране города) и как считать аср. */
  method: z.enum(METHODS),
  asr: z.enum(ASRS),
  scale: z.union([z.literal(1), z.literal(1.15), z.literal(1.3)]),
  /** Коран: где остановились, закладки и размер букв от 0 до 4. */
  reading: z.nullable(place),
  marks: z.array(place),
  ayahSize: z.int().check(z.minimum(0), z.maximum(4)),
  /** Заучивание: сура, сколько её аятов выучено, какой идёт срок повторения и день последнего занятия. */
  learn: z.record(z.string().check(z.regex(/^([1-9]|[1-9]\d|10\d|11[0-4]|[a-z]{2,20})$/)), z.object({n: z.int().check(z.minimum(1), z.maximum(286)), step: z.int().check(z.minimum(0), z.maximum(5)), day})),
  /** Рамадан: каким был день поста. */
  fasts: z.record(day, z.enum(['kept', 'missed'])),
  /** Поправка к числу пропущенных дней: прошлые годы прибавляют, восполненные дни убавляют. */
  debt: z.int(),
  /** День, когда набрался нисаб: от него считают лунный год. Самих сумм нигде нет. */
  zakat: z.nullable(day.check(z.refine(d => d >= FIRST && Date.parse(d) <= Date.now() + 864e5))),
  /** Цель на день в опыте. */
  goal: z.union([z.literal(10), z.literal(20), z.literal(30)]),
  /** Вопросы уроков, где была ошибка: «урок/вопрос». Они первыми приходят в повторении. */
  weak: z.array(z.string()),
  /** Сколько раз в этот день повторяли пройденное. */
  reviews: z.record(day, whole),
})
export type Progress = z.infer<typeof Progress>
export const emptyProgress: Progress = {v: 1, done: {}, tests: {}, at: {}, xp: 0, days: [], prayers: {}, look: 'playful', sex: null, lang: null, start: null, met: false, cityId: null, fix: {}, method: 'auto', asr: 'hanafi', scale: 1, reading: null, marks: [], ayahSize: 1, learn: {}, fasts: {}, debt: 0, zakat: null, goal: 10, weak: [], reviews: {}}

/** Опыт даётся только за знания. */
export const XP = {lesson: 10, test: 30, review: 10, reviewsADay: 3} as const

const studied = (p: Progress, today: string) => (p.days.includes(today) ? p.days : [...p.days, today])
const without = <T>(r: Record<string, T>, key: string) => { const {[key]: _, ...rest} = r; return rest }

export const saveSpot = (p: Progress, id: string, card: number): Progress => ({...p, at: {...p.at, [id]: card}})
/** missed: вопросы, где первый ответ был неверным. За ошибку ничего не отнимается. */
export function completeLesson(p: Progress, id: string, today: string, missed: string[] = []): Progress {
  const next = {...p, at: without(p.at, id), days: studied(p, today), weak: [...new Set([...p.weak, ...missed])]}
  return p.done[id] ? next : {...next, done: {...p.done, [id]: today}, xp: p.xp + XP.lesson}
}
export function passTest(p: Progress, stage: Stage, right: number, today: string): Progress {
  const next = {...p, days: studied(p, today)}
  return right < 8 || p.tests[stage] ? next : {...next, tests: {...p.tests, [stage]: today}, xp: p.xp + XP.test}
}
/** Повторение пройденного. Опыт только за первые три раза в день: очки не копят перебором одних и тех же вопросов. */
export function completeReview(p: Progress, right: string[], wrong: string[], today: string): Progress {
  const n = p.reviews[today] ?? 0
  return {...p, days: studied(p, today), weak: [...new Set([...p.weak.filter(q => !right.includes(q)), ...wrong])], reviews: {...p.reviews, [today]: n + 1}, xp: p.xp + (n < XP.reviewsADay ? XP.review : 0)}
}
/** Опыт, который складывается из самих занятий. */
const earned = (p: Progress, on: (day: string) => boolean) =>
  XP.lesson * Object.values(p.done).filter(on).length + XP.test * Object.values(p.tests).filter(on).length + XP.review * Object.entries(p.reviews).reduce((sum, [d, n]) => sum + (on(d) ? Math.min(n, XP.reviewsADay) : 0), 0)
export const xpToday = (p: Progress, today: string) => earned(p, d => d === today)
export const xpEarned = (p: Progress) => earned(p, () => true)

const startOf = (n: number) => 5 * (n - 1) * (n + 4)
/** Уровень по опыту: 0, 30, 70, 120, 180… Каждый следующий на десять опыта дальше предыдущего. */
export function levelOf(xp: number): {n: number; from: number; to: number; part: number} {
  // сразу по формуле: в чужом файле опыт бывает огромным, и счёт по одному уровню подвешивал экран
  let n = Math.max(1, Math.floor((Math.sqrt(25 + 0.8 * xp) - 3) / 2))
  while (n > 1 && startOf(n) > xp) n--
  while (startOf(n + 1) <= xp) n++
  const from = startOf(n), to = startOf(n + 1)
  return {n, from, to, part: (xp - from) / (to - from)}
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
export type Raw = Record<string, unknown>
export const isRaw = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x)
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
export function sift(raw: Raw): {p: Progress; lost: Raw} {
  const p: Raw = {...emptyProgress}, lost: Raw = {}
  for (const [key, value] of Object.entries(raw)) {
    const field = Object.hasOwn(emptyProgress, key) ? Progress.shape[key as keyof Progress] : null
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
export function join(p: Progress, was: Progress, lost: Raw): Raw {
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

/** Записи нет или она испорчена. Без этого пустота на устройстве выглядела бы как «человек всё удалил» и ушла бы в аккаунт. */
function dropBase() { try { localStorage.removeItem(BASE) } catch { /* хранилища нет */ } }
function read(): {p: Progress; lost: Raw} {
  const mine = {p: state ?? emptyProgress, lost: {}}
  let text: string | null
  try { text = localStorage.getItem(KEY) } catch { return mine }
  if (text === null) { if (!state) dropBase(); return mine }
  try {
    const raw: unknown = JSON.parse(text)
    if (isRaw(raw)) return sift(raw)
  } catch { /* оборванная запись */ }
  dropBase()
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
/** Вся запись целиком, вместе с тем, чего эта версия не понимает. */
export const readAll = read
/** more: непонятные поля, которые пришли вместе с прогрессом из аккаунта. */
export function updateProgress(f: (p: Progress) => Progress, more: Raw = {}) {
  const {p: was, lost: own} = read(), p = f(was), lost = {...more, ...own}
  try { localStorage.setItem(KEY, JSON.stringify(join(p, was, lost))) } catch { /* см. выше */ }
  show(p)
}
/** Прогресс изменили в соседней вкладке. */
const other = (e: StorageEvent) => { if (e.key === KEY) show(read().p) }
export function subscribe(f: () => void) {
  if (!listeners.size) addEventListener('storage', other)
  listeners.add(f)
  return () => { listeners.delete(f); if (!listeners.size) removeEventListener('storage', other) }
}
export const useProgress = (): [Progress, typeof updateProgress] => [useSyncExternalStore(subscribe, snapshot, () => emptyProgress), updateProgress]

/** false, пока страница собрана заранее и прогресс человека ещё не прочитан. */
export const useReady = () => useSyncExternalStore(() => () => {}, () => true, () => false)
/** Для data-wait: страница собрана заранее и о человеке не знает, поэтому личное не видно, пока прогресс не прочитан. Правило стоит в looks.css. */
export const useWait = () => (useReady() ? 'no' : 'yes')
