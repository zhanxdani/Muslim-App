'use client'
import {useRouter} from 'next/navigation'
import {useEffect, useLayoutEffect, useRef, useState, type ReactNode} from 'react'
import {t} from '@/i18n/ru'
import {updateProgress, useProgress, useReady, type Progress} from '@/progress/store'
import {cityName} from '@/times/cities'
import {cityAsked} from './CityAsk'
import {CityPicker} from './CityPicker'
import Link from 'next/link'
import {SkyBand} from './scene/Land'
import {SkyClock} from './scene/useSky'
import {LangSwitch} from './LangSwitch'
import {useTimes} from './useTimes'

type Step = {title: string; text: string; body: (next: (change?: Partial<Progress>) => void) => ReactNode}
/** Город первым: без него нет ни времени намаза, ни киблы, и ответ виден сразу. */
const CITY: Step = {...t.city, body: next => <CityPicker first onPick={() => next()} />}
const STEPS: Step[] = [
  CITY,
  {...t.start.who, body: next => (['curious', 'new', 'refresh'] as const).map(x => <button type="button" className="opt" key={x} onClick={() => next({start: x})}>{t.start.who[x]}</button>)},
  {...t.start.look, body: next => (['playful', 'calm'] as const).map(x => (
    <button type="button" className={`opt look-${x}`} key={x} onClick={() => next({look: x})}><i data-look={x} aria-hidden="true"><SkyBand land={x === 'calm' ? 'hills' : 'land'} sky={x === 'calm' ? 'isha' : 'day'} /></i><b>{t.look[x]}</b><span>{t.start.look[x]}</span></button>
  ))},
]
/** Что дал ответ о городе: ближайший намаз. */
function Picked() {
  const times = useTimes()
  if (times.state !== 'ready') return null
  return <p className="picked"><b>{cityName(times.city)}</b> <span>{t.times.chip(t.prayers[times.next.id], times.next.at, t.times.left(times.next.inMinutes))}</span></p>
}

/** Первый запуск: каждый вопрос можно пропустить. */
export function Start() {
  const [{cityId}] = useProgress(), ready = useReady(), [steps, setSteps] = useState(STEPS), [known, setKnown] = useState(false)
  const [at, setAt] = useState(0), router = useRouter(), head = useRef<HTMLHeadingElement>(null), moved = useRef(false)
  // город уже выбран, например на странице «Время»: второй раз не спрашиваем
  useLayoutEffect(() => { if (!ready || known) return; setKnown(true); if (cityId !== null) setSteps(STEPS.slice(1)) }, [ready, known, cityId])
  useEffect(() => { if (moved.current) head.current?.focus() }, [at])
  const step = steps[at]!
  const go = (to: number) => { moved.current = true; scrollTo(0, 0); setAt(to) }
  const next = (change: Partial<Progress> = {}) => {
    const last = at + 1 === steps.length
    if (step === CITY) cityAsked()
    updateProgress(p => ({...p, ...change, met: p.met || last}))
    if (last) router.replace('/')
    else go(at + 1)
  }
  return (
    <main id="main" className="start" data-known={known || undefined}>
      <SkyBand land="land" className="hero" /><SkyClock />
      <div className="sheet" data-step={step === CITY ? 'city' : undefined}>
      {at > 0 && <Picked />}
      <div className="row"><p className="soft small">{t.start.step(at + 1, steps.length)}</p>{at === 0 && <LangSwitch plain />}</div>
      <h1 ref={head} tabIndex={-1}>{step.title}</h1>
      <p className="soft">{step.text}</p>
      <div className="options" key={step.title}>{step.body(next)}</div>
      <div className="row">{at > 0 && <button type="button" className="link" onClick={() => go(at - 1)}>{t.back}</button>}<button type="button" className="link" onClick={() => next()}>{t.start.skip}</button>{at === 0 && <Link href="/akkaunt/#voyti" className="link">{t.start.have}</Link>}</div>
      </div>
    </main>
  )
}
