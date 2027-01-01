'use client'
import {useSyncExternalStore} from 'react'
import {newer, PRICE, type Dated} from '@/zakat/price'

const KEY = 'put.prices', listeners = new Set<() => void>()
let price: Dated = PRICE, asked = false
function take(got: unknown) {
  const next = newer(price, got)
  if (next === price) return
  price = next
  try { localStorage.setItem(KEY, JSON.stringify({gold: price.gold, date: price.date, rates: price.rates})) } catch { /* места нет: цена проживёт, пока открыта страница */ }
  listeners.forEach(f => f())
}
/** Сначала последняя цена, которую помнит устройство, потом свежая с сервера. Числа человека в запрос не входят. */
async function ask() {
  try { take(JSON.parse(localStorage.getItem(KEY) ?? 'null')) } catch { /* хранилища нет или запись испорчена */ }
  try { const r = await fetch('/api/price'); if (r.ok) take(await r.json()) } catch { /* нет сети: считаем по той цене, что есть, рядом стоит её день */ }
}
function subscribe(f: () => void) {
  listeners.add(f)
  if (!asked) { asked = true; void ask() }
  return () => { listeners.delete(f) }
}
export const usePrice = () => useSyncExternalStore(subscribe, () => price, () => PRICE)
