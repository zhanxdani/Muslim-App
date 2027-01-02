'use client'
import {useEffect, useState} from 'react'
import {t} from '@/i18n/ru'
import {useToday} from '@/progress/useToday'
import Link from 'next/link'
import {ageAt} from '../Moon'
import {Kaaba} from '../qibla/Kaaba'
import {isModel, type ModelName} from './list'
import {Stage} from './Stage'
import {Still} from './Stills'

const s = t.stage
export type NearLinks = Partial<Record<ModelName, {href: string; label: string}>>

/** Страница «Вблизи»: одна большая модель, которую можно повернуть, и выбор под ней. Адрес с решёткой открывает нужную модель сразу. */
export function Near({models, links}: {models: ModelName[]; links: NearLinks}) {
  const [model, setModel] = useState<ModelName>(models[0]!), today = useToday(), date = today ?? undefined, link = links[model]
  useEffect(() => {
    const pick = () => { const h = location.hash.slice(1); if (isModel(h) && models.includes(h)) setModel(h) }
    pick()
    addEventListener('hashchange', pick)
    return () => removeEventListener('hashchange', pick)
  }, [models])
  const choose = (m: ModelName) => { setModel(m); history.replaceState(history.state, '', `#${m}`) }
  return (
    <div className="wrap near">
      <section className="near-view" aria-label={s.names[model]}>
        <Stage key={model} model={model} label={s.names[model]} data={model === 'moon' && today ? {age: ageAt(today)} : undefined} still={<Still model={model} date={date} />} />
        <p role="status"><b>{s.names[model]}</b>{s.notes[model]}{link && <> <Link href={link.href} prefetch={false}>{link.label}</Link></>}</p>
      </section>
      <ul className="near-pick" aria-label={s.pick}>
        {models.map(m => <li key={m}><button type="button" aria-pressed={m === model} onClick={() => choose(m)}><Still model={m} date={date} /><span>{s.names[m]}</span></button></li>)}
      </ul>
    </div>
  )
}
/** Дверь на страницу «Вблизи». */
export function NearStrip() {
  return (
    <Link href="/vblizi/" className="dua-strip near-strip">
      <svg className="near-sign" viewBox="-40 -38 80 78" aria-hidden="true"><Kaaba /></svg>
      <span><b>{s.strip}</b><span>{s.stripText}</span></span>
      <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </Link>
  )
}
