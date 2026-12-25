'use client'
import {useRouter} from 'next/navigation'
import {useEffect, useRef, useState, type ReactNode} from 'react'
import {t} from '@/i18n/ru'
import {updateProgress, type Progress} from '@/progress/store'
import {CityPicker} from './CityPicker'
import Link from './Go'
import {SkyBand} from './scene/Land'
import {SkyClock} from './scene/useSky'
import {LangSwitch} from './LangSwitch'

type Step = {title: string; text: string; body: (next: (change?: Partial<Progress>) => void) => ReactNode}
const STEPS: Step[] = [
  {...t.start.who, body: next => (['curious', 'new', 'refresh'] as const).map(x => <button type="button" className="opt" key={x} onClick={() => next({start: x})}>{t.start.who[x]}</button>)},
  {...t.start.look, body: next => (['playful', 'calm'] as const).map(x => (
    <button type="button" className={`opt look-${x}`} key={x} onClick={() => next({look: x})}><i data-look={x} aria-hidden="true"><SkyBand land={x === 'calm' ? 'hills' : 'land'} sky={x === 'calm' ? 'isha' : 'day'} /></i><b>{t.look[x]}</b><span>{t.start.look[x]}</span></button>
  ))},
  {...t.city, body: next => <CityPicker onPick={() => next()} />},
]

/** Первый запуск: каждый вопрос можно пропустить. */
export function Start() {
  const [at, setAt] = useState(0), router = useRouter(), head = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (at) head.current?.focus() }, [at])
  const step = STEPS[at]!
  const next = (change: Partial<Progress> = {}) => {
    const last = at + 1 === STEPS.length
    updateProgress(p => ({...p, ...change, met: p.met || last}))
    if (last) router.replace('/')
    else setAt(at + 1)
  }
  return (
    <main id="main" className="start">
      <SkyBand land="land" className="hero" /><SkyClock />
      <div className="sheet">
      {at === 0 && <LangSwitch plain />}
      <p className="soft small">{t.start.step(at + 1, STEPS.length)}</p>
      <h1 ref={head} tabIndex={-1}>{step.title}</h1>
      <p className="soft">{step.text}</p>
      <div className="options" key={at}>{step.body(next)}</div>
      <div className="row"><button type="button" className="link" onClick={() => next()}>{t.start.skip}</button>{at === 0 && <Link href="/akkaunt/#voyti" className="link">{t.start.have}</Link>}</div>
      </div>
    </main>
  )
}
