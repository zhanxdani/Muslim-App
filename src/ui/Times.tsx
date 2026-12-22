'use client'
import Link from 'next/link'
import {useState} from 'react'
import {t} from '@/i18n/ru'
import {TIMES, useProgress, type TimeId} from '@/progress/store'
import {cityName} from '@/times/cities'
import {CityPicker} from './CityPicker'
import {DayArc} from './DayArc'
import {useTimes, type Times} from './useTimes'

/** Одна строка для лёгкого вида. */
export function TimesChip({times}: {times: Times}) {
  if (times.state === 'wait') return <div className="chip-wait" />
  if (times.state === 'no-city') return <Link href="/vremya/" className="chip">{t.times.choose}</Link>
  return <Link href="/vremya/" className="chip">{t.times.chip(t.prayers[times.next.id], times.next.at, t.times.left(times.next.inMinutes))}</Link>
}
/** Крупно время до намаза, дуга дня и шесть времён. */
export function TimesBoard({times}: {times: Times}) {
  if (times.state === 'no-city') return <Link href="/vremya/" className="btn quiet">{t.times.choose}</Link>
  if (times.state === 'wait') return <p className="soft board-wait">{t.times.loading}</p>
  const {city, clock, today, next, source} = times
  return (
    <section className="board">
      <p className="small soft">{cityName(city)}, {clock}</p>
      <p className="big">{t.times.left(next.inMinutes)}</p>
      <p>{t.times.until(t.prayers[next.id])}</p>
      <DayArc day={today} clock={clock} next={next} />
      <ul className="times-list" aria-label={t.times.title}>
        {TIMES.map(id => <li key={id} aria-current={id === next.id && next.date === today.date ? 'time' : undefined}><span>{t.prayers[id]}</span><span>{today[id]}</span></li>)}
      </ul>
      <p className="small soft" role="status">{t.times.source[source]}</p>
    </section>
  )
}
function Fixes() {
  const [{fix}, update] = useProgress()
  const add = (id: TimeId, n: number) => update(p => {
    const {[id]: was = 0, ...rest} = p.fix, now = Math.max(-60, Math.min(60, was + n))
    return {...p, fix: now ? {...rest, [id]: now} : rest}
  })
  return (
    <details className="card">
      <summary>{t.times.fix}</summary>
      <p className="small soft">{t.times.fixText}</p>
      <ul className="fixes">
        {TIMES.map(id => (
          <li key={id}><span>{t.prayers[id]}</span>
            <button type="button" aria-label={t.times.earlier(t.prayers[id])} onClick={() => add(id, -1)}>−</button>
            <output>{t.times.minutes(fix[id] ?? 0)}</output>
            <button type="button" aria-label={t.times.later(t.prayers[id])} onClick={() => add(id, 1)}>+</button>
          </li>
        ))}
      </ul>
    </details>
  )
}
export function TimesPage() {
  const times = useTimes(), [choosing, setChoosing] = useState(false)
  if (choosing || times.state === 'no-city') return <><p className="soft">{t.city.text}</p><CityPicker focus={choosing} onPick={() => setChoosing(false)} /></>
  return <><TimesBoard times={times} /><button type="button" className="link" onClick={() => setChoosing(true)}>{t.times.change}</button><Fixes /></>
}
