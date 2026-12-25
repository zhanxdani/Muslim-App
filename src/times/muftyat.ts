import {addDays} from '@/progress/streak'
import {countryOf, type City} from './cities'
import type {DayTimes} from './next'

const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
const PREFIX = 'put.times.', FRESH = 7 * 864e5

/** Проверяет ответ службы: все дни года по порядку и все шесть времён. Иначе ошибка: неверное время хуже, чем расчёт. */
export function parseYear(json: unknown, year: number): DayTimes[] {
  const rows = (json as {result?: Record<string, string>[]}).result
  if (!Array.isArray(rows)) throw new Error('нет расписания')
  let date = `${year}-01-01`
  const days = rows.map(r => {
    if (r.Date !== date) throw new Error(`ожидался день ${date}`)
    for (const k of KEYS) if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(r[k] ?? '')) throw new Error(`${date}: нет времени ${k}`)
    date = addDays(date, 1)
    return {date: r.Date, ...Object.fromEntries(KEYS.map(k => [k, r[k]!]))} as DayTimes
  })
  if (date !== `${year + 1}-01-01`) throw new Error('год неполный')
  return days
}

type Saved = {at: number; days: string[]}
const key = (city: City, year: number) => `${PREFIX}${city.id}.${year}`
/** На устройстве год лежит коротко: строка из шести времён на день. */
function saved(city: City, year: number): {days: DayTimes[]; fresh: boolean} | null {
  try {
    const s = JSON.parse(localStorage.getItem(key(city, year)) ?? 'null') as Saved | null
    if (!s) return null
    const result = s.days.map((d, i) => ({Date: addDays(`${year}-01-01`, i), ...Object.fromEntries(d.split(' ').map((t, k) => [KEYS[k]!, t]))}))
    return {days: parseYear({result}, year), fresh: Date.now() - s.at < FRESH}
  } catch { return null }
}
function save(city: City, year: number, days: DayTimes[]) {
  try {
    // расписания других городов больше не нужны
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX) && !k.startsWith(`${PREFIX}${city.id}.`)) localStorage.removeItem(k)
    localStorage.setItem(key(city, year), JSON.stringify({at: Date.now(), days: days.map(d => KEYS.map(k => d[k]).join(' '))} satisfies Saved))
  } catch { /* хранилище запрещено: таблица живёт до закрытия вкладки */ }
}

/** Расписание города на год: с устройства, а если его нет или оно старше недели, из службы. Без сети остаётся старое. */
export async function loadYear(city: City, year: number, onSaved?: (days: DayTimes[]) => void): Promise<DayTimes[]> {
  const old = saved(city, year)
  if (old?.fresh) return old.days
  if (old) onSaved?.(old.days)
  try {
    // Казахстан: служба ДУМК отвечает браузеру напрямую. Кыргызстан: муфтият браузеру чужого сайта не отвечает, спрашиваем через свой сервер
    const url = countryOf(city) === 'kg' ? `/api/times-kg?id=${city.id - 20000}&year=${year}` : `https://api.muftyat.kz/prayer-times/${year}/${city.lat}/${city.lng}`
    const r = await fetch(url, {signal: AbortSignal.timeout(15_000), referrerPolicy: 'no-referrer'})
    if (!r.ok) throw new Error(String(r.status))
    const days = parseYear(await r.json(), year)
    save(city, year, days)
    return days
  } catch (e) {
    if (old) return old.days
    throw e
  }
}
