import type {Price} from './count'

export type Dated = Price & {date: string}
/** Учётная цена грамма золота у Национального банка и примерная цена грамма серебра на этот день. С ними расчёт работает и без интернета. */
export const PRICE: Dated = {gold: 53_479.78, silver: 630, date: '2026-12-24'}
/** Цена с сервера заменяет прежнюю, только если она похожа на правду, новее и не из будущего. */
export function newer(now: Dated, got: unknown, today = Date.now()): Dated {
  const {gold, date} = (typeof got === 'object' && got ? got : {}) as {gold?: unknown; date?: unknown}
  const fits = typeof gold === 'number' && gold > PRICE.gold / 10 && gold < PRICE.gold * 10 && typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date) && date > now.date && Date.parse(date) <= today + 1728e5
  return fits ? {...now, gold, date} : now
}
