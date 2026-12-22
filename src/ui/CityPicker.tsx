'use client'
import {useEffect, useId, useState} from 'react'
import {t} from '@/i18n/ru'
import {updateProgress} from '@/progress/store'
import {cityName, loadCities, searchCity, type City} from '@/times/cities'
import {rememberCity} from './useTimes'

export function CityPicker({onPick, focus = false}: {onPick: () => void; focus?: boolean}) {
  const [q, setQ] = useState(''), [cities, setCities] = useState<City[] | 'failed' | null>(null), id = useId()
  useEffect(() => { loadCities().then(setCities, () => setCities('failed')) }, [])
  const found = Array.isArray(cities) ? searchCity(q, cities) : []
  const pick = (c: City) => { rememberCity(c); updateProgress(p => ({...p, cityId: c.id})); onPick() }
  return (
    <div className="city">
      <label htmlFor={id}>{t.city.label}</label>
      <input id={id} type="search" autoComplete="off" enterKeyHint="search" value={q} onChange={e => setQ(e.target.value)} ref={focus ? el => { if (el && !el.value) el.focus() } : undefined} />
      <p className="small soft" role="status">{cities === 'failed' ? t.city.failed : q.trim() && cities && !found.length ? t.city.none : t.city.hint}</p>
      <ul className="rows">{found.map(c => <li key={c.id}><button type="button" onClick={() => pick(c)}><b>{cityName(c)}</b> <span className="soft small">{cityName(c) === c.title ? c.region : `${c.title}, ${c.region}`}</span></button></li>)}</ul>
    </div>
  )
}
