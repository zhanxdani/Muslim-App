'use client'
import {useLayoutEffect, useState} from 'react'
import {updateProgress, useProgress} from '@/progress/store'
import {addDays} from '@/progress/streak'
import {calcDay, howFor, type How} from '@/times/calc'
import {countryOf, HERE, loadCities, tableOf, WORLD, type City} from '@/times/cities'
import {loadYear} from '@/times/muftyat'
import {applyFix, cityNow, minuteOf, nextPrayer, type DayTimes, type NextPrayer} from '@/times/next'
import {keepPlace, locate, mayLocate, moved, placeHere, savedPlaces} from '@/times/places'
import {zoneOf} from '@/times/zone'

const CITY = 'put.city', CHANGED = 'put-city'
/** Город целиком лежит рядом с прогрессом, чтобы не загружать весь список ради координат. Событие нужно, когда место с тем же номером переехало. */
export function rememberCity({names: _, ...city}: City) {
  try { localStorage.setItem(CITY, JSON.stringify(city)) } catch { /* найдём по номеру в списке */ }
  dispatchEvent(new Event(CHANGED))
}
/** Человек выбрал город: он сразу годится для времени и киблы. */
export const chooseCity = (one: City) => { rememberCity(one); updateProgress(p => ({...p, cityId: one.id})) }
export const cityInMind = (): City | null => { try { return JSON.parse(localStorage.getItem(CITY) ?? 'null') as City | null } catch { return null } }
/** Страна города сразу, не дожидаясь списка. null: города ещё нет. */
export function landOf(id: number | null): string | null {
  if (id === null) return null
  if (id > 0 && id < WORLD) return countryOf({id})
  const city = cityInMind()
  return city?.id === id ? countryOf(city) : null
}
async function cityById(id: number): Promise<City | null> {
  const last = cityInMind()
  if (last?.id === id) return last
  const found = (id < 0 ? savedPlaces() : await loadCities()).find(c => c.id === id) ?? null
  if (found) rememberCity(found)
  return found
}

export type Times =
  | {state: 'wait'} | {state: 'no-city'}
  | Ready
type Source = 'official' | 'fixed' | 'mixed' | 'loading' | 'calc'
/** day и from отвечают за любой день тех лет, расписание которых загружено. Для остальных время рассчитано. */
/** how: чем считали там, где готового расписания нет. official: для этого города и выбора есть готовое расписание ДУМК. */
export type Ready = {state: 'ready'; how: How; official: boolean; city: City; now: Date; clock: string; today: DayTimes; next: NextPrayer; source: Source; day: (date: string) => DayTimes; from: (date: string) => Source}

/* Что уже узнали за это посещение. Со следующей страницы человек видит город и время сразу, в первом же кадре, а не через миг после него.
   До первого показа здесь пусто: собранная заранее страница о городе не знает, и программа должна начать с того же. */
let awake = false, here: City | null = null
const shelf: Record<string, DayTimes[] | 'none'> = {}
let asked = false
/** «Моё место» идёт за человеком: если доступ уже разрешён, раз за посещение смотрим, не переехал ли он. Сам браузер ничего не спрашивает. */
async function follow(was: City) {
  if (asked || was.id !== HERE) return
  asked = true
  try {
    if (!(await mayLocate())) return
    const [lat, lng] = await locate()
    if (!moved(was, lat, lng)) return
    const place = placeHere(lat, lng, await loadCities(), new Date(), was)
    if (cityInMind()?.id === HERE) { keepPlace(place); rememberCity(place) }
  } catch { /* место не узнали: остаётся прежнее */ }
}
/** Город человека. missing: номер, которого нет в списке. attempt растёт, когда появилась сеть. */
export function useCity(attempt = 0) {
  const [{cityId}] = useProgress(), [city, setCity] = useState(here), [missing, setMissing] = useState<number | null>(null), [change, setChange] = useState(0)
  useLayoutEffect(() => { const on = () => setChange(n => n + 1); addEventListener(CHANGED, on); return () => removeEventListener(CHANGED, on) }, [])
  useLayoutEffect(() => {
    let left = false
    if (cityId !== null) cityById(cityId).then(c => { if (!left) { here = c; setCity(c); if (c) void follow(c); else setMissing(cityId) } }, () => { /* списка нет без сети: попробуем при появлении */ })
    return () => { left = true }
  }, [cityId, attempt, change])
  return {city: city?.id === cityId ? city : null, none: cityId === null || missing === cityId}
}

/** Всё начинается до показа экрана: во время плавного перехода обычные эффекты ждут его конца, и время появлялось бы с опозданием. ahead: год, который понадобится раньше декабря. */
export function useTimes(ahead?: number): Times {
  const [{fix, method, asr}] = useProgress()
  const [now, setNow] = useState(() => (awake ? new Date() : null))
  const [tables, setTables] = useState(() => ({...shelf}))
  const [attempt, setAttempt] = useState(0)
  const {city, none} = useCity(attempt)

  useLayoutEffect(() => {
    awake = true
    const tick = () => setNow(new Date()), again = () => setAttempt(n => n + 1)
    tick()
    const timer = setInterval(tick, 5000)
    document.addEventListener('visibilitychange', tick)
    addEventListener('online', again)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); removeEventListener('online', again) }
  }, [])

  const zone = city ? zoneOf(city) : 0, book = city && tableOf(city)
  const date = now && city ? cityNow(now, zone).date : null
  const year = date ? Number(date.slice(0, 4)) : 0, soon = date?.slice(5, 7) === '12' ? year + 1 : ahead && ahead > year ? ahead : 0
  // готовые расписания ДУМК и муфтията Кыргызстана ханафитские: при своём способе расчёта считаем сами
  const official = !!book && method === 'auto' && asr === 'hanafi'
  useLayoutEffect(() => {
    if (!book || !year || !official) return
    let left = false
    const put = (y: number, days: DayTimes[] | 'none') => {
      const k = `${book.id}.${y}`
      if (days !== 'none' || !Array.isArray(shelf[k])) shelf[k] = days
      if (!left) setTables({...shelf})
    }
    for (const y of soon ? [year, soon] : [year]) loadYear(book, y, d => put(y, d)).then(d => put(y, d), () => put(y, 'none'))
    return () => { left = true }
  }, [book?.id, year, soon, attempt, official]) // eslint-disable-line react-hooks/exhaustive-deps

  if (none) return now ? {state: 'no-city'} : {state: 'wait'}
  if (!now || !city || !date) return {state: 'wait'}
  const how = howFor(city, method, asr), list = (y: string | number) => (official ? tables[`${book.id}.${y}`] : 'none')
  const table = list(year), fixed = Object.keys(fix).length > 0
  const day = (d: string) => {
    const t = list(d.slice(0, 4)), found = Array.isArray(t) ? t.find(x => x.date === d) : undefined
    return applyFix(found ?? calcDay(Number(city.lat), Number(city.lng), zone, d, how), fix)
  }
  // летом на севере иша бывает после полуночи: до неё идёт ещё вчерашний день
  const before = day(addDays(date, -1)), late = minuteOf(before, 'isha') > 1440, tomorrow = day(addDays(date, 1))
  const next = nextPrayer([...(late ? [before] : []), day(date), tomorrow, day(addDays(date, 2))], now, zone)!, today = next.date < date ? before : day(date)
  const nextTable = list(next.date.slice(0, 4))
  const source = !table ? 'loading' : table === 'none' ? 'calc' : nextTable === 'none' ? 'mixed' : fixed ? 'fixed' : 'official'
  const from = (d: string): Source => { const t = list(d.slice(0, 4)); return !t ? 'loading' : t === 'none' ? 'calc' : fixed ? 'fixed' : 'official' }
  return {state: 'ready', how, official, city, now, clock: cityNow(now, zone).time, today, next, source, day, from}
}
