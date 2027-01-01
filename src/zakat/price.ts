import {countryOf} from '@/times/cities'
import type {Price} from './count'

/** В чём считать: сомы или тенге. */
export type Money = 'kgs' | 'kzt'
/** gold и silver в тенге, как у банка. kgs: сколько тенге стоит один сом. */
export type Dated = Price & {date: string; kgs: number}
/** Учётная цена грамма золота у Национального банка Казахстана, его же курс сома и примерная цена грамма серебра на этот день. С ними расчёт работает и без интернета. */
export const PRICE: Dated = {gold: 53_479.78, silver: 630, date: '2026-12-24', kgs: 5.28}
/** Цена с сервера заменяет прежнюю, только если она похожа на правду, новее и не из будущего. */
export function newer(now: Dated, got: unknown, today = Date.now()): Dated {
  const {gold, date, kgs} = (typeof got === 'object' && got ? got : {}) as {gold?: unknown; date?: unknown; kgs?: unknown}
  const fits = typeof gold === 'number' && gold > PRICE.gold / 10 && gold < PRICE.gold * 10 && typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date) && date > now.date && Date.parse(date) <= today + 1728e5
  return fits ? {...now, gold, date, kgs: typeof kgs === 'number' && kgs > PRICE.kgs / 5 && kgs < PRICE.kgs * 5 ? kgs : now.kgs} : now
}
const cents = (n: number) => Math.round(n * 100) / 100
/** Мировая цена золота одна, поэтому цена в сомах: цена банка, делённая на курс сома. */
export const priceIn = ({gold, silver, kgs}: Dated, money: Money): Price => (money === 'kzt' ? {gold, silver} : {gold: cents(gold / kgs), silver: cents(silver / kgs)})
/** Сайт для Кыргызстана: считаем в сомах. Тенге, если человек выбрал город Казахстана. */
export const moneyFor = (cityId: number | null): Money => (cityId !== null && countryOf({id: cityId}) === 'kz' ? 'kzt' : 'kgs')
