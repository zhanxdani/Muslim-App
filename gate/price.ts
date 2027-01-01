/*
 * Цена грамма чистого золота и курсы денег. Национальный банк Казахстана каждый рабочий день ставит их на свои страницы, отсюда и берём.
 * Банку о посетителе ничего не известно: спрашивает сервер, а не браузер человека.
 */
export const BANK = 'https://nationalbank.kz/ru/gold/zoloto'
/** Курсы банка на день, день пишут как 24.12.2026. */
export const RATES = 'https://nationalbank.kz/rss/get_rates.cfm?fdate='
type Gold = {gold: number; date: string}
const HOUR = 3_600_000, ROW = /<td>\s*(\d{4}-\d\d-\d\d)\s*<\/td>\s*<td>\s*(\d[\d\s]*\.\d\d)\s*<\/td>/g

/** Самая свежая строка таблицы. null: страница не та или устроена иначе, тогда лучше прежняя цена, чем случайное число. */
export function goldFrom(html: string, now = Date.now()): Gold | null {
  if (!html.includes('1 грамма золота')) return null
  const rows = [...html.replaceAll('&nbsp;', ' ').matchAll(ROW)].map(m => ({date: m[1]!, gold: Number(m[2]!.replace(/\s/g, ''))}))
  return rows.filter(r => r.gold > 0 && Date.parse(r.date) <= now + 48 * HOUR).sort((a, b) => (a.date < b.date ? 1 : -1))[0] ?? null
}
/** Сколько тенге стоят чужие деньги: kgs, usd, eur и другие. null: ответ не тот, тогда остаются прежние курсы. */
export function ratesFrom(xml: string): Record<string, number> | null {
  const rates: Record<string, number> = {}
  for (const [, name, cost, per] of xml.matchAll(/<title>([A-Z]{3})<\/title>\s*<description>([\d.]+)<\/description>\s*<quant>(\d+)<\/quant>/g)) {
    const one = Number(cost) / Number(per)
    if (one > 0 && Number.isFinite(one)) rates[name!.toLowerCase()] = Number(one.toPrecision(6))
  }
  return Object.keys(rates).length ? rates : null
}
const day = (now: number) => new Intl.DateTimeFormat('ru', {timeZone: 'Asia/Almaty', day: '2-digit', month: '2-digit', year: 'numeric'}).format(now)
const json = (status: number, body: object, cache: string) => new Response(JSON.stringify(body), {status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': cache, 'x-content-type-options': 'nosniff'}})
const bank = (url: string) => fetch(url, {signal: AbortSignal.timeout(9_000), headers: {accept: 'text/html, application/xml'}})

export function prices(get: (url: string) => Promise<Response> = bank, now = Date.now) {
  let known: Gold | null = null, rates: Record<string, number> | null = null, next = 0, asking: Promise<void> | null = null
  async function refresh() {
    const read = (url: string) => get(url).then(r => (r.ok ? r.text() : ''), () => '')
    const [page, list] = await Promise.all([read(BANK), read(RATES + day(now()))]), got = goldFrom(page, now())
    if (got) known = got
    rates = ratesFrom(list) ?? rates
    next = now() + (got ? 3 * HOUR : HOUR / 12)
  }
  return async function handle(request: Request): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') return json(405, {error: 'bad'}, 'no-store')
    if (now() >= next) await (asking ??= refresh().finally(() => { asking = null }))
    return known ? json(200, rates ? {...known, rates} : known, 'public, max-age=0, s-maxage=10800, stale-while-revalidate=86400') : json(502, {error: 'bank'}, 'no-store')
  }
}
