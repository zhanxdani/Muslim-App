import {PRICE} from '../src/zakat/price'

/** В проверках к сайту банка не ходим: сервер отвечает ценой, которая уже вложена в сайт. */
export const known = async () => Response.json({gold: PRICE.gold, date: PRICE.date, rates: PRICE.rates})
