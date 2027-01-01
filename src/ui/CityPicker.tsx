'use client'
import {useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type FormEvent} from 'react'
import {t} from '@/i18n/ru'
import {abroad, bigCities, capitals, cityName, europe, guessCity, loadCities, searchCity, type City} from '@/times/cities'
import {cityNow} from '@/times/next'
import {clocksFor, dropPlace, keepPlace, locate, nextId, parsePoint, placeAt, placeHere, savedPlaces} from '@/times/places'
import {zoneOf} from '@/times/zone'
import {chooseCity, cityInMind} from './useTimes'

const c = t.city
function Chips({label, list, onPick, children}: {label: string; list: City[]; onPick: (c: City) => void; children?: React.ReactNode}) {
  const id = useId()
  return <section className="places"><h2 id={id}>{label}</h2><ul className="often" aria-labelledby={id}>{list.map(one => <li key={one.id}><button type="button" onClick={() => onPick(one)}>{cityName(one)}</button></li>)}{children}</ul></section>
}
const Credit = () => <p className="small soft">{c.credit} <a href="https://www.geonames.org/">GeoNames</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.ru">CC BY 4.0</a></p>
const Far = ({fold, children}: {fold: boolean; children: React.ReactNode}) => (fold ? <details className="own far"><summary>{c.far}</summary><div>{children}</div></details> : children)
/** Место, которого нет в списке: имя и числа с карты. Страна и часы берутся от города рядом, человек видит их до сохранения. */
function NewPlace({cities, onSave}: {cities: City[]; onSave: (place: City) => void}) {
  const id = useId(), [name, setName] = useState(''), [text, setText] = useState(''), [by, setBy] = useState(0), [tried, setTried] = useState(false)
  const point = useMemo(() => parsePoint(text), [text]), near = useMemo(() => (point ? clocksFor(...point, cities, new Date()) : []), [point, cities]), chosen = near[by] ?? near[0]
  const wrong = text.trim() ? !point : tried
  const save = (e: FormEvent) => {
    e.preventDefault(); setTried(true)
    if (point && chosen) onSave(placeAt(nextId(), name.trim().slice(0, 40) || c.noName, ...point, chosen, cities))
  }
  return (
    <details className="own">
      <summary>{c.add}</summary>
      <form onSubmit={save} noValidate>
        <label htmlFor={`${id}n`}>{c.name}</label>
        <input id={`${id}n`} autoComplete="off" maxLength={40} value={name} onChange={e => setName(e.target.value)} />
        <label htmlFor={`${id}p`}>{c.point}</label>
        <input id={`${id}p`} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="42.8746, 74.5698" aria-describedby={`${id}h`} aria-invalid={wrong || undefined} value={text} onChange={e => { setText(e.target.value); setBy(0) }} />
        <p id={`${id}h`} className="small soft">{c.pointText}</p>
        {near.length > 1 && <label className="by">{c.by}<select value={by} onChange={e => setBy(Number(e.target.value))}>{near.map((one, i) => <option key={one.id} value={i}>{c.byCity(cityName(one), cityNow(new Date(), zoneOf(one)).time)}</option>)}</select></label>}
        <p className="small" role="status">{wrong ? c.pointWrong : chosen ? c.near(cityName(chosen), cityNow(new Date(), zoneOf(chosen)).time) : ''}</p>
        <button type="submit" className="btn">{c.save}</button>
      </form>
    </details>
  )
}
/** Часы телефона, пока страницу собирают заранее, неизвестны. */
export const useClockZone = () => useSyncExternalStore(() => () => {}, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => undefined)
/** Выбор города: с телефона, свои места, частые города, поиск по всему миру и место по координатам. first: первый запуск, сверху догадка по часам, дальние города свёрнуты, чтобы весь вопрос был виден сразу. */
export function CityPicker({onPick, focus = false, first = false}: {onPick: () => void; focus?: boolean; first?: boolean}) {
  const [q, setQ] = useState(''), [cities, setCities] = useState<City[] | 'failed' | null>(null), id = useId(), [mine, setMine] = useState<City[]>([]), [all, setAll] = useState(false)
  const [here, setHere] = useState<'asking' | 'refused' | 'lost' | null>(null), box = useRef<HTMLDivElement>(null)
  useEffect(() => { let left = false; loadCities().then(got => { if (!left) { setCities(got); setMine(savedPlaces()) } }, () => { if (!left) setCities('failed') }); return () => { left = true } }, [])
  const list = Array.isArray(cities) ? cities : null, found = list ? searchCity(q, list) : [], asked = !!q.trim()
  const zone = useClockZone(), guess = useMemo(() => (first ? guessCity(zone, list ?? []) : null), [first, zone, list])
  const pick = (one: City) => { chooseCity(one); onPick() }
  const own = (place: City) => { keepPlace(place); pick(place) }
  const find = async () => {
    if (here === 'asking') return
    setHere('asking')
    try {
      const [lat, lng] = await locate(), was = cityInMind()
      own(placeHere(lat, lng, await loadCities(), new Date(), was))
    } catch (e) { setHere((e as GeolocationPositionError).code === 1 ? 'refused' : 'lost') }
  }
  const drop = (place: City) => { dropPlace(place.id); setMine(savedPlaces()); box.current?.querySelector<HTMLElement>('input')?.focus() }
  return (
    <div className="city" ref={box}>
      {guess && <p id={`${id}g`}>{c.guess}</p>}
      <div className="quick">
      {guess && <button type="button" className="btn guess" aria-describedby={`${id}g`} onClick={() => pick(guess)}>{cityName(guess)}</button>}
      <button type="button" className={guess ? 'btn quiet here' : 'btn here'} aria-busy={here === 'asking' || undefined} onClick={find}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="6.5" /><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" /><path d="M12 2v3.500M12 18.500V22M2 12h3.500M18.500 12H22" /></svg>
        {here === 'asking' ? c.asking : c.here}
      </button>
      </div>
      <p className="small" role="status">{here === 'refused' ? c.refused : here === 'lost' ? c.lost : ''}</p>
      <label htmlFor={id}>{c.label}</label>
      <input id={id} type="search" autoComplete="off" enterKeyHint="search" value={q} onChange={e => setQ(e.target.value)} ref={focus ? el => { if (el && !el.value) el.focus() } : undefined} />
      <p className="small soft" role="status">{cities === 'failed' ? c.failed : asked && cities && !found.length ? c.none : first && !asked ? '' : c.hint}</p>
      {asked && <ul className="rows">{found.map(one => <li key={one.id}><button type="button" onClick={() => pick(one)}><b>{cityName(one)}</b> <span className="soft small">{cityName(one) === one.title ? one.region : `${one.title}, ${one.region}`}</span></button></li>)}</ul>}
      {!asked && first && <Chips label={c.often} list={bigCities.filter(one => one.id !== guess?.id).slice(0, 6)} onPick={pick} />}
      {!asked && list && <Far fold={first}>
        {mine.length > 0 && <section className="places"><h2 id={`${id}m`}>{c.own}</h2><ul className="often" aria-labelledby={`${id}m`}>{mine.map(one => <li key={one.id} className="mine"><button type="button" onClick={() => pick(one)}>{cityName(one)}</button><button type="button" aria-label={c.drop(cityName(one))} onClick={() => drop(one)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></li>)}</ul></section>}
        {!first && <Chips label={c.often} list={bigCities} onPick={pick} />}
        <Chips label={c.europe} list={all ? capitals(list) : europe(list)} onPick={pick}><li><button type="button" className="more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? c.fewer : c.capitals}</button></li></Chips>
        <Chips label={c.abroad} list={abroad(list)} onPick={pick} />
        {first && <><NewPlace cities={list} onSave={own} /><Credit /></>}
      </Far>}
      {!first && <>{list && <NewPlace cities={list} onSave={own} />}<Credit /></>}
    </div>
  )
}
