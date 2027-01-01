import type {Price} from './count'

/** Сколько тенге стоит одна единица денег в день PRICE.date, у Национального банка Казахстана. По этому же списку видно, какие деньги знает расчёт. */
const RATES = {kgs: 5.28, rub: 5.58, usd: 461.66, eur: 493.19, uzs: 0.0384, tjs: 50.29, try: 8.97, gbp: 589.12, uah: 10.26, byn: 153.41, gel: 180.83, amd: 1.305, azn: 272.37, mdl: 24.81, pln: 111.15, czk: 20.17, huf: 1.345, ron: 92.24, sek: 43.97, nok: 46.46, dkk: 65.98, chf: 533.4, sar: 123.08, aed: 125.7, qar: 126.92, kwd: 1488.99, cad: 321.42, aud: 299.89, krw: 0.3448, jpy: 2.85, cny: 68.88, inr: 4.97, pkr: 1.67, myr: 110.82, idr: 0.02506, egp: 8.57, ils: 139.47}
export type Foreign = keyof typeof RATES
/** В чём считать: сомы, тенге или деньги страны, где живёт человек. */
export type Money = 'kzt' | Foreign
export const FOREIGN = Object.keys(RATES) as Foreign[]
/** gold и silver в тенге, как у банка. */
export type Dated = Price & {date: string; rates: Record<Foreign, number>}
/** Учётная цена грамма золота у Национального банка Казахстана, его же курсы и примерная цена грамма серебра на этот день. С ними расчёт работает и без интернета. */
export const PRICE: Dated = {gold: 53_479.78, silver: 630, date: '2026-12-24', rates: RATES}
/** Цена с сервера заменяет прежнюю, только если она похожа на правду, новее и не из будущего. Курс, которого нет или который нелеп, остаётся прежним. */
export function newer(now: Dated, got: unknown, today = Date.now()): Dated {
  const {gold, date, rates} = (typeof got === 'object' && got ? got : {}) as {gold?: unknown; date?: unknown; rates?: unknown}, fresh = (typeof rates === 'object' && rates ? rates : {}) as Record<string, unknown>
  const fits = typeof gold === 'number' && gold > PRICE.gold / 10 && gold < PRICE.gold * 10 && typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date) && date > now.date && Date.parse(date) <= today + 1728e5
  const rate = (m: Foreign) => { const n = fresh[m]; return typeof n === 'number' && n > RATES[m] / 5 && n < RATES[m] * 5 ? n : now.rates[m] }
  return fits ? {...now, gold, date, rates: Object.fromEntries(FOREIGN.map(m => [m, rate(m)])) as Dated['rates']} : now
}
const cents = (n: number) => Math.round(n * 100) / 100
/** Мировая цена золота одна, поэтому цена в других деньгах: цена банка, делённая на курс. */
export const priceIn = ({gold, silver, rates}: Dated, money: Money): Price => (money === 'kzt' ? {gold, silver} : {gold: cents(gold / rates[money]), silver: cents(silver / rates[money])})
/** Деньги страны. Евро и у тех, у кого он свой, и у соседей, чьих денег в списке банка нет. */
const EURO = 'at be bg cy de ee es fi fr gr hr ie it lt lu lv mt nl pt si sk ad mc me sm va xk al ba is mk rs'.split(' ')
const LANDS: Record<string, Money> = {kg: 'kgs', kz: 'kzt', ru: 'rub', uz: 'uzs', tj: 'tjs', tr: 'try', gb: 'gbp', ua: 'uah', by: 'byn', ge: 'gel', am: 'amd', az: 'azn', md: 'mdl', pl: 'pln', cz: 'czk', hu: 'huf', ro: 'ron', se: 'sek', no: 'nok', dk: 'dkk', ch: 'chf', li: 'chf', sa: 'sar', ae: 'aed', qa: 'qar', kw: 'kwd', ca: 'cad', au: 'aud', kr: 'krw', jp: 'jpy', cn: 'cny', in: 'inr', pk: 'pkr', my: 'myr', id: 'idr', eg: 'egp', il: 'ils', ps: 'ils'}
/** Сайт для Кыргызстана: пока города нет, считаем в сомах. Для страны, чьих денег в списке банка нет, в долларах. */
export const moneyFor = (land: string | null): Money => (land === null ? 'kgs' : LANDS[land] ?? (EURO.includes(land) ? 'eur' : 'usd'))
/** Что предлагаем на выбор. Деньги своей страны добавятся первыми, если их здесь нет. */
export const USUAL: Money[] = ['kgs', 'kzt', 'rub', 'usd', 'eur']
/** Знак денег рядом с числом. */
export const SIGN: Record<Money, string> = {kgs: 'сом', kzt: '₸', rub: '₽', usd: '$', eur: '€', uzs: 'сум', tjs: 'сомони', try: '₺', gbp: '£', uah: '₴', byn: 'BYN', gel: '₾', amd: '֏', azn: '₼', mdl: 'MDL', pln: 'zł', czk: 'Kč', huf: 'Ft', ron: 'RON', sek: 'SEK', nok: 'NOK', dkk: 'DKK', chf: 'CHF', sar: 'SAR', aed: 'AED', qar: 'QAR', kwd: 'KWD', cad: 'CAD', aud: 'AUD', krw: '₩', jpy: 'JPY', cny: 'CNY', inr: '₹', pkr: 'PKR', myr: 'MYR', idr: 'IDR', egp: 'EGP', ils: '₪'}
