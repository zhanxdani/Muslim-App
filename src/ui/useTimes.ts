'use client'
import {useLayoutEffect, useState} from 'react'
import {useProgress} from '@/progress/store'
import {addDays} from '@/progress/streak'
import {calcDay, howFor, type How} from '@/times/calc'
import {countryOf, loadCities, type City} from '@/times/cities'
import {loadYear} from '@/times/muftyat'
import {applyFix, cityNow, nextPrayer, type DayTimes, type NextPrayer} from '@/times/next'

const CITY = 'put.city'
/** Город целиком лежит рядом с прогрессом, чтобы не загружать весь список ради координат. */
export function rememberCity(city: City) { try { localStorage.setItem(CITY, JSON.stringify(city)) } catch { /* найдём по номеру в списке */ } }
async function cityById(id: number): Promise<City | null> {
  try { const c = JSON.parse(localStorage.getItem(CITY) ?? 'null') as City | null; if (c?.id === id) return c } catch { /* битая запись */ }
  const found = (await loadCities()).find(c => c.id === id) ?? null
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

/** Город человека. missing: номер, которого нет в списке. attempt растёт, когда появилась сеть. */
export function useCity(attempt = 0) {
  const [{cityId}] = useProgress(), [city, setCity] = useState<City | null>(null), [missing, setMissing] = useState<number | null>(null)
  useLayoutEffect(() => {
    let left = false
    if (cityId !== null) cityById(cityId).then(c => { if (!left) { setCity(c); if (!c) setMissing(cityId) } }, () => { /* списка нет без сети: попробуем при появлении */ })
    return () => { left = true }
  }, [cityId, attempt])
  return {city: city?.id === cityId ? city : null, none: cityId === null || missing === cityId}
}

/** Всё начинается до показа экрана: во время плавного перехода обычные эффекты ждут его конца, и время появлялось бы с опозданием. ahead: год, который понадобится раньше декабря. */
export function useTimes(ahead?: number): Times {
  const [{fix, method, asr}] = useProgress()
  const [now, setNow] = useState<Date | null>(null)
  const [tables, setTables] = useState<Record<string, DayTimes[] | 'none'>>({})
  const [attempt, setAttempt] = useState(0)
  const {city: here, none} = useCity(attempt)

  useLayoutEffect(() => {
    const tick = () => setNow(new Date()), again = () => setAttempt(n => n + 1)
    tick()
    const timer = setInterval(tick, 5000)
    document.addEventListener('visibilitychange', tick)
    addEventListener('online', again)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); removeEventListener('online', again) }
  }, [])

  const date = now && here ? cityNow(now, here.tz).date : null
  const year = date ? Number(date.slice(0, 4)) : 0, soon = date?.slice(5, 7) === '12' ? year + 1 : ahead && ahead > year ? ahead : 0
  // готовое расписание есть только у ДУМК и только ханафитское: при своём способе расчёта и для Кыргызстана считаем сами
  const official = !!here && countryOf(here) === 'kz' && method === 'auto' && asr === 'hanafi'
  useLayoutEffect(() => {
    if (!here || !year || !official) return
    let left = false
    const put = (y: number, days: DayTimes[] | 'none') => { if (!left) setTables(t => (days === 'none' && Array.isArray(t[`${here.id}.${y}`]) ? t : {...t, [`${here.id}.${y}`]: days})) }
    for (const y of soon ? [year, soon] : [year]) loadYear(here, y, d => put(y, d)).then(d => put(y, d), () => put(y, 'none'))
    return () => { left = true }
  }, [here, year, soon, attempt, official])

  if (none) return now ? {state: 'no-city'} : {state: 'wait'}
  if (!now || !here || !date) return {state: 'wait'}
  const how = howFor(here, method, asr), list = (y: string | number) => (official ? tables[`${here.id}.${y}`] : 'none')
  const table = list(year), fixed = Object.keys(fix).length > 0
  const day = (d: string) => {
    const t = list(d.slice(0, 4)), found = Array.isArray(t) ? t.find(x => x.date === d) : undefined
    return applyFix(found ?? calcDay(Number(here.lat), Number(here.lng), here.tz, d, how), fix)
  }
  const today = day(date), next = nextPrayer([today, day(addDays(date, 1))], now, here.tz)!
  const nextTable = list(next.date.slice(0, 4))
  const source = !table ? 'loading' : table === 'none' ? 'calc' : nextTable === 'none' ? 'mixed' : fixed ? 'fixed' : 'official'
  const from = (d: string): Source => { const t = list(d.slice(0, 4)); return !t ? 'loading' : t === 'none' ? 'calc' : fixed ? 'fixed' : 'official' }
  return {state: 'ready', how, official, city: here, now, clock: cityNow(now, here.tz).time, today, next, source, day, from}
}
