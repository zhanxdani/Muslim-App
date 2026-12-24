'use client'
import {useLayoutEffect, useMemo, useRef, useState, type ReactNode} from 'react'
import {t} from '@/i18n/ru'
import {declination} from '@/qibla/declination'
import {sideOf, turn, type Heading, type Side} from '@/qibla/heading'
import {phaseOf, sunAt, sunMeets, sunOverKaaba} from '@/qibla/sun'
import {qiblaFrom, windOf} from '@/qibla/where'
import {cityName, type City} from '@/times/cities'
import {cityNow} from '@/times/next'
import {CityPicker} from '../CityPicker'
import {SkyBand} from '../scene/Land'
import {useSky} from '../scene/useSky'
import {useTimes} from '../useTimes'
import {useWakeLock} from '../useWakeLock'
import {Dial} from './Dial'
import {QiblaMap} from './QiblaMap'
import {useCompass} from './useCompass'

const q = t.qibla
/** Сколько ещё показываем солнце над Каабой, когда минута прошла. */
const LINGER = 6e5

function useDay(city: City | null, date: string | null) {
  return useMemo(() => {
    if (!city || !date) return null
    const lat = Number(city.lat), lng = Number(city.lng), {bearing, km} = qiblaFrom(lat, lng), start = Date.parse(date) - city.tz * 36e5, meets = (from: number) => sunMeets(bearing, new Date(from), lat, lng)
    return {lat, lng, bearing, km, wind: windOf(bearing), extra: declination(lat, lng), meets: meets(start), again: meets(start + 864e5) !== null}
  }, [city, date])
}
const longDay = (date: string) => new Intl.DateTimeFormat('ru', {timeZone: 'UTC', day: 'numeric', month: 'long'}).format(new Date(date))

export function QiblaPage({children}: {children?: ReactNode}) {
  const times = useTimes(), [choosing, setChoosing] = useState(false)
  useSky(times)
  const ready = times.state === 'ready' ? times : null, day = useDay(ready?.city ?? null, ready?.today.date ?? null)
  const dial = useRef<HTMLDivElement>(null), left = useRef<HTMLSpanElement>(null), was = useRef<Side | null>(null), last = useRef<Heading | null>(null)
  const [side, setSide] = useState<Side | null>(null)
  const show = (h: Heading) => {
    last.current = h
    if (!day) return
    const north = h.degrees + day.extra, off = turn(north, day.bearing), next = sideOf(h, off, was.current)
    dial.current?.style.setProperty('--h', north.toFixed(1))
    if (left.current) left.current.textContent = next === 'right' || next === 'left' ? q.more(Math.round(Math.abs(off))) : ''
    if (next === was.current) return
    was.current = next
    setSide(next)
    if (next === 'here' && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(60)
  }
  const {state, start} = useCompass(show), live = state === 'on' && side !== null
  // Неподвижный телефон новых градусов не шлёт: показываем последние, когда сменился город или круг нарисован заново
  useLayoutEffect(() => { if (last.current) show(last.current) }, [day, live, choosing])
  useWakeLock(live)
  if (choosing || times.state === 'no-city') return (
    <>
      <SkyBand shared land="land" className="top pick"><div className="wrap"><h1>{q.title}</h1><p>{t.city.text}</p><CityPicker focus={choosing} onPick={() => setChoosing(false)} /></div></SkyBand>
      {children}
    </>
  )
  const sun = ready && day && sunAt(ready.now, day.lat, day.lng), phase = sun ? phaseOf(sun.altitude) : 'sun', over = ready && sunOverKaaba(new Date(ready.now.getTime() - LINGER)), wait = day ? 'no' : 'yes', deg = day ? Math.round(day.bearing) : 0
  const clock = (d: Date) => cityNow(d, ready!.city.tz)
  return (
    <>
      <SkyBand shared className="top qib-top">
        <div className="wrap">
          <h1>{q.title}</h1>
          <div className="where" data-wait={wait}>
            <p>{ready && cityName(ready.city)}</p>
            <p className="qib-aim">{day && q.from(day.wind, deg)}</p>
          </div>
          <div className="dial-box" data-side={live ? side : undefined} data-wait={wait}>{day && <Dial ref={dial} bearing={day.bearing} sun={sun} live={live} label={q.dial(day.wind, deg)} />}</div>
          <div className="tells" data-wait={wait}>
            <p className="turn-to" role="status">{live ? q[side] : q.still}</p>
            {live && <span className="left-to" ref={left} aria-hidden="true" />}
            {(state === 'refused' || state === 'silent') && <p role="alert">{q[state]}</p>}
            {state === 'ask' && <button type="button" className="btn" onClick={start}>{q.on}</button>}
          </div>
        </div>
      </SkyBand>
      <div className="wrap qib-ways" data-wait={wait}>
        <section className="card" aria-labelledby="way">
          {live ? <><h2 id="way">{q.check}</h2><p>{q.metal}</p><p>{q.by[phase]}</p></>
            : <><h2 id="way">{q.way[phase]}</h2><ol>{q.steps[phase].map(s => <li key={s}>{s}</li>)}</ol>{phase !== 'star' && <p className="soft">{q.eyes[phase]}</p>}</>}
        </section>
        {ready && day && over && (
          <div className="qib-sun">
            <section aria-labelledby="meets"><h2 id="meets">{day.meets ? q.today(clock(day.meets).time) : q.never}</h2><p>{!day.meets ? q.neverText : ready.now < day.meets ? q.meets : day.again ? q.met : q.metLast}</p></section>
            <section aria-labelledby="over"><h2 id="over">{q.over}</h2><p>{q.overText} <b>{q.overAt(`${longDay(clock(over).date)} ${clock(over).date.slice(0, 4)}`, clock(over).time)}</b></p></section>
          </div>
        )}
      </div>
      <section className="wrap qib-road" aria-labelledby="road" data-wait={wait}>
        {ready && day && <>
          <div><h2 id="road">{q.road(Math.round(day.km).toLocaleString('ru'))}</h2><p>{q.roadText}</p><p className="soft">{q.city}</p><button type="button" className="btn quiet" onClick={() => { setChoosing(true); scrollTo(0, 0) }}>{t.times.change}</button></div>
          <QiblaMap lat={day.lat} lng={day.lng} city={cityName(ready.city)} />
        </>}
      </section>
      {children}
    </>
  )
}
