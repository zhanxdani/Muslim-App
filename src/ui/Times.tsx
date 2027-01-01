'use client'
import Link from './Go'
import {useState} from 'react'
import {t} from '@/i18n/ru'
import {TIMES, useProgress, type TimeId} from '@/progress/store'
import {ASRS, METHODS, angles, farNote, ownMethod, type Asr, type Method} from '@/times/calc'
import {cityName, countryOf, tableOf} from '@/times/cities'
import {Choice} from './Choice'
import {CityPicker} from './CityPicker'
import {DayArc} from './DayArc'
import {QiblaStrip} from './qibla/QiblaStrip'
import {RamadanStrip} from './RamadanStrip'
import {SkyBand} from './scene/Land'
import {useSky} from './scene/useSky'
import {useTimes, type Ready, type Times} from './useTimes'

/** Откуда время: готовое расписание или расчёт, и чьим способом. */
export const sourceText = (times: Ready, source = times.source) => (!times.official ? t.times.by[times.how.method] : countryOf(times.city) === 'kg' ? t.times.sourceKg[source] : t.times.source[source])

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
  const {city, clock, today, next} = times, note = times.official ? null : farNote(Number(city.lat), today.date)
  return (
    <section className="board">
      <div className="left">
        <p>{cityName(city)}, {clock}</p>
        <p className="big">{t.times.left(next.inMinutes)}</p>
        <p className="until">{t.times.until(t.prayers[next.id])}</p>
        <p className="small" role="status">{sourceText(times)}</p>
        {note && <p className="small">{t.times[note]}</p>}
      </div>
      <DayArc day={today} clock={clock} next={next} />
      <ul className="times-list" aria-label={t.times.title}>
        {TIMES.map(id => <li key={id} aria-current={id === next.id && next.date === today.date ? 'time' : undefined}><span>{t.prayers[id]}</span><span>{today[id]}</span></li>)}
      </ul>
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
/** Чьим способом считать и как считать аср. Выбор остаётся на устройстве. */
function How({times}: {times: Times}) {
  const [{method, asr}, update] = useProgress(), h = t.times.how
  const name = (m: Exclude<Method, 'auto'>) => `${h.names[m]} (${h.angles(angles(m).fajr, angles(m).isha)})`
  const city = times.state === 'ready' ? times.city : null, auto = city && ownMethod(city), book = city && tableOf(city) && (countryOf(city) === 'kg' ? 'kg' : 'kz')
  return (
    <details className="card how">
      <summary>{h.title}</summary>
      <p className="small soft">{h.text}</p>
      <Choice<Method> name="method" legend={h.method} value={method} onChange={method => update(p => ({...p, method}))} options={METHODS.map(m => [m, m === 'auto' ? (auto ? h.auto(h.names[auto]) : h.auto('')) : name(m)])} />
      <Choice<Asr> name="asr" legend={h.asr} value={asr} onChange={asr => update(p => ({...p, asr}))} options={ASRS.map(a => [a, h.asrs[a]])} />
      {city && <p className="small soft">{h.ready[book || 'none']}</p>}
    </details>
  )
}
export function TimesPage() {
  const times = useTimes(), [choosing, setChoosing] = useState(false)
  useSky(times)
  const picking = choosing || times.state === 'no-city'
  return (
    <>
      <SkyBand shared land={picking ? 'land' : 'hills'} className={picking ? 'top pick' : 'top clock'}>
        <div className="wrap"><h1>{t.times.title}</h1>{picking ? <><p>{t.city.text}</p><CityPicker focus={choosing} onPick={() => setChoosing(false)} /></> : <TimesBoard times={times} />}</div>
      </SkyBand>
      {!picking && <div className="wrap tools"><RamadanStrip times={times} always /><QiblaStrip /><button type="button" className="btn quiet" onClick={() => setChoosing(true)}>{t.times.change}</button><How times={times} /><Fixes /></div>}
    </>
  )
}
