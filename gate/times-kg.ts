/*
 * Расписание намазов муфтията Кыргызстана на год для одного места.
 * Муфтият не разрешает браузеру чужого сайта читать свои ответы, поэтому спрашивает сервер. Заодно муфтияту ничего не известно о посетителе.
 * За один запрос муфтият отдаёт не больше двух месяцев: год собирается из шести.
 */
export const MUFTIYAT = 'https://muftiyat.kg/ru/api/v1/calendar'
type Row = {Date: string; fajr: string; sunrise: string; dhuhr: string; asr: string; maghrib: string; isha: string}
const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const, TIME = /^([01]\d|2[0-3]):[0-5]\d$/, DAY = 86_400_000
const two = (n: number) => String(n).padStart(2, '0')

/** Шесть отрезков года по два месяца, как их ждёт муфтият: день-месяц-год. */
export const RANGES = (year: number): [string, string][] => [1, 3, 5, 7, 9, 11].map(m => [`01-${two(m)}-${year}`, `${new Date(Date.UTC(year, m + 1, 0)).getUTCDate()}-${two(m + 1)}-${year}`])

/** Год из шести ответов: все дни по порядку и все шесть времён. null: чего-то нет, тогда лучше расчёт, чем расписание с дырой. */
export function yearFrom(parts: unknown[], year: number): Row[] | null {
  if (parts.length !== 6) return null
  const rows: Row[] = []
  let day = Date.UTC(year, 0, 1)
  for (const part of parts) {
    const list = (part as {prayertimes?: unknown} | null)?.prayertimes
    if (!Array.isArray(list)) return null
    for (const r of list as Record<string, unknown>[]) {
      const d = new Date(day), date = `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}`
      if (r?.date !== `${date.slice(8)}-${date.slice(5, 7)}-${date.slice(0, 4)}`) return null
      if (!KEYS.every(k => typeof r[k] === 'string' && TIME.test(r[k]))) return null
      rows.push({Date: date, ...Object.fromEntries(KEYS.map(k => [k, r[k]]))} as Row)
      day += DAY
    }
  }
  return day === Date.UTC(year + 1, 0, 1) ? rows : null
}

const json = (status: number, body: object, cache: string) => new Response(JSON.stringify(body), {status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': cache, 'x-content-type-options': 'nosniff'}})
const muftiyat = (id: number, from: string, to: string) => fetch(`${MUFTIYAT}/${id}/?start=${from}&end=${to}`, {signal: AbortSignal.timeout(9_000), headers: {accept: 'application/json'}})

/** /api/times-kg?id=<номер места у муфтията>&year=<год>. Ответ того же вида, что у службы ДУМК: {result: [{Date, fajr, …}]}. */
export function kgTimes(get: (id: number, from: string, to: string) => Promise<Response> = muftiyat, now = Date.now) {
  const known = new Map<string, {at: number; rows: Row[]}>(), asking = new Map<string, Promise<Row[] | null>>()
  async function load(id: number, year: number): Promise<Row[] | null> {
    try {
      const parts = await Promise.all(RANGES(year).map(async ([from, to]) => { const r = await get(id, from, to); return r.ok ? ((await r.json()) as unknown) : null }))
      return yearFrom(parts, year)
    } catch { return null }
  }
  return async function handle(request: Request): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') return json(405, {error: 'bad'}, 'no-store')
    const q = new URL(request.url).searchParams, id = q.get('id') ?? '', year = q.get('year') ?? '', thisYear = new Date(now()).getUTCFullYear()
    // номера мест у муфтията идут до 130; годы только соседние, чтобы через нас нельзя было засыпать муфтият запросами
    if (!/^[1-9]\d{0,2}$/.test(id) || Number(id) > 300 || !/^\d{4}$/.test(year) || Math.abs(Number(year) - thisYear) > 1) return json(400, {error: 'bad'}, 'no-store')
    const key = `${id}.${year}`, had = known.get(key)
    let rows = had && now() - had.at < 7 * DAY ? had.rows : null
    if (!rows) {
      let wait = asking.get(key)
      if (!wait) { wait = load(Number(id), Number(year)).finally(() => asking.delete(key)); asking.set(key, wait) }
      rows = (await wait) ?? had?.rows ?? null
      if (rows && rows !== had?.rows) { if (known.size > 400) known.clear(); known.set(key, {at: now(), rows}) }
    }
    return rows ? json(200, {result: rows}, 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800') : json(502, {error: 'muftiyat'}, 'no-store')
  }
}
