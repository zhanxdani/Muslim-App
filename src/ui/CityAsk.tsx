'use client'
import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {t} from '@/i18n/ru'
import {useProgress, useReady} from '@/progress/store'
import {cityName, guessCity, loadCities, type City} from '@/times/cities'
import {useClockZone} from './CityPicker'
import Link from 'next/link'
import {chooseCity, type Times} from './useTimes'

const ASKED = 'put.city-asked'
/** Спросили один раз и получили ответ, хотя бы «не сейчас»: больше сами не спрашиваем. */
export const cityAsked = () => { try { localStorage.setItem(ASKED, '1') } catch { /* спросим ещё раз в другой раз */ } }
export const cityWasAsked = () => { try { return localStorage.getItem(ASKED) !== null } catch { return false } }

const Go = () => <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
/** Вопрос о городе для тех, у кого первого запуска не было: вошли в аккаунт с нового телефона. Город с аккаунтом не переезжает, он остаётся на устройстве. */
export function CityAsk({times}: {times: Times}) {
  const [{cityId}] = useProgress(), ready = useReady(), zone = useClockZone(), [show, setShow] = useState<'ask' | 'done' | null>(null), [mine, setMine] = useState<City | null>(null), done = useRef<HTMLAnchorElement>(null)
  const ask = show === 'ask' && cityId === null, guess = mine ?? guessCity(zone)
  useLayoutEffect(() => { if (ready && !cityWasAsked()) setShow('ask') }, [ready])
  // город другой страны есть только в большом списке: он нужен лишь тому, у кого правда спрашиваем
  useEffect(() => { let left = false; if (ask && zone && !guessCity(zone)) loadCities().then(all => { if (!left) setMine(guessCity(zone, all)) }, () => { /* предложим выбрать самому */ }); return () => { left = true } }, [ask, zone])
  useEffect(() => { if (show === 'done') done.current?.focus() }, [show])
  if (show === 'done' && guess) {
    const next = times.state === 'ready' ? times.next : null
    return <Link href="/vremya/" ref={done} className="dua-strip city-ask"><Pin /><span><b>{cityName(guess)}</b><span>{next && t.times.chip(t.prayers[next.id], next.at, t.times.left(next.inMinutes))}</span></span><Go /></Link>
  }
  if (!ask) return null
  return (
    <section className="dua-strip city-ask" aria-labelledby="city-ask">
      <Pin />
      <div>
        <h2 id="city-ask">{t.city.title}</h2><p>{t.city.why}</p>
        <div className="picks">
          {guess ? <><button type="button" className="btn" onClick={() => { chooseCity(guess); cityAsked(); setMine(guess); setShow('done') }}>{cityName(guess)}</button><Link href="/vremya/" className="link">{t.city.other}</Link></> : <Link href="/vremya/" className="btn">{t.times.choose}</Link>}
          <button type="button" className="link" onClick={() => { cityAsked(); setShow(null) }}>{t.city.later}</button>
        </div>
      </div>
    </section>
  )
}
const Pin = () => (
  <svg className="pin" viewBox="0 0 54 66" aria-hidden="true">
    <ellipse cx="27" cy="59" rx="15" ry="4" fill="#0e7c7b" opacity=".18" />
    <path d="M27 57C17 43 8 34 8 23a19 19 0 0 1 38 0c0 11-9 20-19 34z" fill="#0e7c7b" />
    <path d="M27 57C17 43 8 34 8 23A19 19 0 0 1 27 4z" fill="#2aa39b" />
    <circle cx="27" cy="23" r="11.500" fill="#fff6e0" />
    <path d="M31.500 29.200a8 8 0 1 1 0-12.400 6.400 6.400 0 1 0 0 12.400z" fill="#f2ba38" />
  </svg>
)
