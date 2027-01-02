'use client'
import Link from 'next/link'
import {t} from '@/i18n/ru'
import {useToday} from '@/progress/useToday'
import {monthDays, monthFor, MONTHS} from '@/ramadan/dates'
import {fastDay, fastNow} from '@/ramadan/now'
import {cityNow} from '@/times/next'
import {zoneOf} from '@/times/zone'
import {Moon} from './Moon'
import type {Times} from './useTimes'

/** Где сейчас пост. null, пока не прочитан город. */
export function fastState(times: Times, today: string | null) {
  const date = times.state === 'ready' ? cityNow(times.now, zoneOf(times.city)).date : times.state === 'no-city' ? today : null
  if (!date) return null
  const month = monthFor(date), now = times.state === 'ready' ? fastNow(month, times.day, times.now, zoneOf(times.city)) : fastDay(month, date)
  return {date, month, now}
}
const NEAR = 60, s = t.ramadan.strip
/** Дверь в раздел «Рамадан». always: стоит и тогда, когда до рамадана далеко. */
export function RamadanStrip({times, always = false}: {times: Times; always?: boolean}) {
  const today = useToday(), state = fastState(times, today), now = state?.now
  if (!always && (!now || now.kind === 'over' || (now.kind === 'before' && now.days > NEAR))) return null
  const of = state ? monthDays(state.month).length : 0
  const [title, text] = !now || now.kind === 'over' ? [t.ramadan.title, s.text]
    : now.kind === 'before' ? [s.before(now.days), s.text]
    : now.kind === 'feast' ? [t.ramadan.feast, s.text]
    : now.kind === 'in' ? [t.ramadan.title, t.ramadan.dayOf(now.n, of)]
    : [s[now.kind](now.at), s.left(t.times.left(now.inMinutes), now.n, of)]
  return (
    <Link href="/ramadan/" className="ram-strip" data-sky="isha">
      <Moon date={!state || now?.kind === 'before' || now?.kind === 'over' ? CRESCENT : state.date} seas />
      <span data-wait={state ? 'no' : 'yes'}><b>{title}</b><span>{text}</span></span>
      <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </Link>
  )
}
/** Пока рамадан не наступил, ждём его молодой месяц. */
export const CRESCENT = monthDays(MONTHS.at(-1)!)[1]!
