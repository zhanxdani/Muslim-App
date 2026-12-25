'use client'
import {useSyncExternalStore} from 'react'
import {BASE, emptyProgress, isRaw, join, readAll, sift, updateProgress, type Progress, type Raw} from '@/progress/store'
import {keysOf, seal, unseal, type Keys} from './crypto'
import {DEVICE, merge, same, shared, type Shared} from './merge'

/** Чем закончилось действие. offline: сеть или сервер не ответили, denied: имя или пароль не подошли, wait: слишком много попыток. */
export type Result = 'ok' | 'taken' | 'denied' | 'offline' | 'wait'
export type State = 'saved' | 'saving' | 'waiting' | 'denied'
export type Account = {name: string; state: State; at: string | null}
/** Что устройство помнит об аккаунте. */
type Session = Keys & {v: 1; name: string; rev: number; at: string | null; denied?: boolean}

const KEY = 'put.account'
/** Метки записей, отправленных после прошлой встречи. Запись могла дойти, а ответ нет: тогда сервер вернёт одну из них. */
const SENT = 'put.sent'
const memory = new Map<string, unknown>() // если браузер запрещает хранилище
function recall<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null } catch { return (memory.get(key) as T | undefined) ?? null }
}
function keep(key: string, value: unknown) {
  if (value === null) memory.delete(key); else memory.set(key, value)
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)) } catch { /* до перезагрузки помним сами */ }
}
const session = () => { const s = recall<Session>(KEY); return s?.v === 1 ? s : null }
/** base: прогресс, каким он был при этой встрече с сервером. Он записывается первым: если вкладку закроют посередине, сверка всё равно сойдётся. */
function remember(s: Session | null, base?: Shared | null) {
  if (base !== undefined) { keep(BASE, base); keep(SENT, null) }
  keep(KEY, s)
  tell()
}

/* Для экранов */
let state: State = 'saved', shown: Account | null = null, seen = ''
const listeners = new Set<() => void>()
export function accountNow(): Account | null {
  const s = session(), now = s && {name: s.name, state: s.denied ? ('denied' as const) : state, at: s.at}, key = JSON.stringify(now)
  if (key !== seen) { seen = key; shown = now }
  return shown
}
const tell = () => listeners.forEach(f => f())
const say = (x: State) => { if (x !== state) { state = x; tell() } }
const other = (e: StorageEvent) => { if (e.key === KEY) tell() }
function subscribe(f: () => void) {
  if (!listeners.size) addEventListener('storage', other)
  listeners.add(f)
  return () => { listeners.delete(f); if (!listeners.size) removeEventListener('storage', other) }
}
export const useAccount = () => useSyncExternalStore(subscribe, accountNow, () => null)

/* Разговор с сервером */
type Reply = {status: number; rev?: number; box?: string; error?: string}
async function ask(op: string, {id, auth}: Keys, more: object = {}): Promise<Reply> {
  const body = JSON.stringify({op, id, auth, ...more})
  try {
    // keepalive: запись дойдёт, даже если вкладку закрыли сразу после урока. Больше 64 КБ так отправить нельзя
    const r = await fetch('/api/account', {method: 'POST', headers: {'content-type': 'application/json'}, body, keepalive: body.length < 60_000, cache: 'no-store'})
    // вход по коду отвечает страницей, а не данными
    return r.headers.get('content-type')?.startsWith('application/json') ? {status: r.status, ...((await r.json()) as object)} : {status: 0}
  } catch { return {status: 0} }
}
const verdict = (r: Reply): Result => (r.status === 200 || r.status === 201 ? 'ok' : r.status === 401 ? 'denied' : r.status === 429 ? 'wait' : r.error === 'taken' ? 'taken' : 'offline')

/* По одному действию за раз, в том числе между вкладками */
let queue: Promise<unknown> = Promise.resolve()
function alone<T>(f: () => Promise<T>): Promise<T> {
  const run = () => ('locks' in navigator && navigator.locks ? (navigator.locks.request(KEY, f) as Promise<T>) : f())
  const next = queue.then(run, run)
  queue = next.catch(() => {})
  return next
}

/** То, что шифруется: прогресс без настроек устройства, вместе с полями, которых эта версия не знает. */
function pack(): {mine: Shared; text: string} {
  const {p, lost} = readAll(), all: Raw = {...join(p, p, lost)}
  for (const k of DEVICE) delete all[k]
  return {mine: shared(p), text: JSON.stringify(all)}
}
async function open(keys: Keys, box: string): Promise<{theirs: Shared; more: Raw}> {
  const raw: unknown = JSON.parse(await unseal(keys, box))
  if (!isRaw(raw)) throw new Error('box')
  for (const k of DEVICE) delete raw[k]
  const {p, lost} = sift(raw)
  return {theirs: shared(p), more: lost}
}
const time = () => new Date().toISOString()
/** Каждая запись начинается со случайных чисел шифра, двух одинаковых не бывает. По содержимому узнавать нельзя: два устройства могли сделать одно и то же. */
const tag = (box: string) => box.slice(0, 16)
async function sending(keys: Keys, text: string) { const box = await seal(keys, text); keep(SENT, [...(recall<string[]>(SENT) ?? []), tag(box)].slice(-20)); return box }
/** С чем сравнивать при сведении. Если сервер вернул нашу же запись, она и есть прошлая встреча: иначе повторения и дни поста сложились бы сами с собой. */
const since = (base: Shared | null, theirs: Shared, box: string) => (base && (recall<string[]>(SENT) ?? []).includes(tag(box)) ? theirs : base)

/** Сводит устройство с аккаунтом. Возвращает, на чём остановились. */
async function meet(s: Session): Promise<Result> {
  for (let i = 0; i < 5; i++) {
    // base нет, если запись на устройстве пропала: тогда берём всё, что есть в аккаунте
    const {mine, text} = pack(), base = recall<Shared>(BASE)
    const r = !base ? await ask('load', s) : same(mine, base) ? await ask('load', s, {rev: s.rev}) : await ask('save', s, {rev: s.rev, box: await sending(s, text)})
    if (r.box && r.rev) { // на сервере новее
      const {theirs, more} = await open(s, r.box)
      const was = since(base, theirs, r.box)
      updateProgress(p => ({...p, ...merge(was, shared(p), theirs)}), more)
      remember((s = {...s, rev: r.rev, at: time()}), theirs)
      if (same(shared(readAll().p), theirs)) return 'ok'
      continue
    }
    const v = verdict(r)
    if (v !== 'ok') { if (v === 'denied') remember({...s, denied: true}); return v }
    remember({...s, rev: r.rev!, at: time()}, mine)
    return 'ok'
  }
  return 'offline'
}
async function met(): Promise<Result> {
  const s = session()
  if (!s) return 'ok'
  if (s.denied) return 'denied'
  say('saving')
  const r = await meet(s).catch((): Result => 'offline')
  say(r === 'ok' ? 'saved' : 'waiting')
  return r
}
export const sync = () => alone(met)
/** Есть ли на устройстве то, чего ещё нет в аккаунте. place: только место, где остановились в уроке или в Коране. */
export function unsaved(): false | 'place' | 'all' {
  const {mine} = pack(), base = recall<Shared>(BASE)
  if (!session() || same(mine, base)) return false
  return base && same({...mine, at: base.at, reading: base.reading}, base) ? 'place' : 'all'
}

export const createAccount = (name: string, password: string) => alone(async (): Promise<Result> => {
  const keys = await keysOf(name, password), {mine, text} = pack(), r = await ask('create', keys, {box: await seal(keys, text)}), v = verdict(r)
  if (v !== 'ok') return v
  say('saved')
  remember({v: 1, name: shownName(name), ...keys, rev: r.rev!, at: time()}, mine)
  return 'ok'
})
/** add: прибавить к аккаунту то, что уже пройдено на этом устройстве. Иначе оно заменяется. */
export const signIn = (name: string, password: string, add: boolean) => alone(async (): Promise<Result> => {
  const keys = await keysOf(name, password), r = await ask('load', keys), v = verdict(r)
  if (v !== 'ok') return v
  const was = session(), base = was?.id === keys.id ? recall<Shared>(BASE) : null // тот же аккаунт после смены пароля
  try {
    const {theirs, more} = await open(keys, r.box!)
    // на устройстве остался чужой аккаунт, в который не войти: его занятия в этот аккаунт не складываем
    const own = was ? was.id === keys.id : add
    updateProgress(p => ({...p, ...(own ? merge(since(base, theirs, r.box!), shared(p), theirs) : theirs), met: true}), more)
    say('saved')
    remember({v: 1, name: shownName(name), ...keys, rev: r.rev!, at: time()}, theirs)
  } catch { return 'offline' }
  await met()
  return 'ok'
})
/** anyway: выйти, даже если последние занятия не удалось сохранить. Прогресс с устройства убирается: следующим здесь может войти другой человек. */
export const signOut = (anyway = false) => alone(async (): Promise<Result> => {
  const r = await met()
  if (r !== 'ok' && !anyway && unsaved()) return r
  remember(null, null)
  updateProgress(({look, cityId, fix, method, asr, scale, ayahSize, lang}): Progress => ({...emptyProgress, met: true, look, cityId, fix, method, asr, scale, ayahSize, lang}))
  return 'ok'
})
export const changePassword = (password: string) => alone(async (): Promise<Result> => {
  for (let i = 0; i < 3; i++) {
    const before = await met(), s = session()
    if (before !== 'ok' || !s) return before
    const keys = await keysOf(s.name, password), {mine, text} = pack()
    const r = await ask('password', s, {next: keys.auth, rev: s.rev, box: await sending(keys, text)})
    if (r.error === 'stale') continue
    if (verdict(r) === 'ok') remember({...s, ...keys, rev: r.rev!, at: time()}, mine)
    return verdict(r)
  }
  return 'offline'
})
/** Запись на сервере стирается, прогресс на этом устройстве остаётся. */
export const removeAccount = () => alone(async (): Promise<Result> => {
  const s = session(), r = s ? verdict(await ask('remove', s)) : 'ok'
  if (r === 'ok') remember(null, null)
  return r
})
const shownName = (name: string) => name.trim().replace(/\s+/g, ' ')
