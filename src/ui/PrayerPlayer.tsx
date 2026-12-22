'use client'
import {useEffect, useRef, useState, type MouseEvent} from 'react'
import {config} from '@/config'
import type {Marked} from '@/content/load'
import type {Book, PrayerGuide, Sex} from '@/content/schema'
import {t} from '@/i18n/ru'
import {useProgress} from '@/progress/store'
import {BySexText, SexSwitch} from './BySexText'
import {DraftBadge} from './DraftBadge'
import {Pose, type Art} from './Pose'
import {Report} from './Report'
import {Solo} from './Solo'
import {Sources} from './Sources'
import {useWakeLock} from './useWakeLock'

export function PrayerPlayer({guide, art, books}: {guide: Marked<PrayerGuide>; art: Art; books: Book[]}) {
  const [{sex}] = useProgress()
  const [at, setAt] = useState(0)
  const top = useRef<HTMLHeadingElement>(null)
  useWakeLock()
  const {steps} = guide, step = steps[at]!, last = at === steps.length - 1

  useEffect(() => {
    // ссылка на шаг: /namaz/fajr/#r1-ruku
    const open = () => { const i = steps.findIndex(s => `#${s.id}` === location.hash); if (i >= 0) setAt(i) }
    open()
    addEventListener('hashchange', open)
    return () => removeEventListener('hashchange', open)
  }, [steps])
  const go = (n: number) => {
    if (n < 0 || n >= steps.length) return
    setAt(n)
    scrollTo({top: 0})
    top.current?.focus({preventScroll: true})
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.key === 'ArrowRight') go(at + 1)
      if (e.key === 'ArrowLeft') go(at - 1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const tap = (e: MouseEvent<HTMLElement>) => {
    if (getSelection()?.toString()) return
    const {left, width} = e.currentTarget.getBoundingClientRect()
    go(e.clientX > left + width / 2 ? at + 1 : at - 1)
  }
  return (
    <Solo closeHref="/namaz/" closeLabel={t.prayer.close} step={at + 1} total={steps.length} label={t.prayer.step(at + 1, steps.length)}>
      <h1 className="kicker">{guide.title}</h1>
      <div className="row"><DraftBadge approved={guide.approved} review={guide.review} /><p className="small soft">{t.prayer.rakat(step.rakat, guide.rakats)}</p></div>
      <article className="card step" data-testid="step" onClick={tap}>
        <div className="poses">{(sex ? [sex] : ['male', 'female'] satisfies Sex[] as Sex[]).map(s => <Pose key={s} id={step.pose} sex={s} art={art} label={t.prayer.pose(step.title, s)} />)}</div>
        <h2 ref={top} tabIndex={-1}>{step.title}</h2>
        <p className="arabic" lang="ar" dir="rtl">{step.arabic}</p>
        <p className="lines"><b>{step.translit}</b></p>
        {step.repeat > 1 && <p className="times">{t.prayer.repeat(step.repeat)}</p>}
        <p className={step.translation.includes('\n') ? 'lines many' : 'lines'}>{step.translation}</p>
        <div className="note"><p>{step.note}</p>{step.bySex && <BySexText text={step.bySex} />}</div>
      </article>
      <div className="pager sticky">
        <button type="button" className="btn quiet" onClick={() => go(at - 1)} disabled={at === 0}>{t.back}</button>
        <button type="button" className="btn" onClick={() => go(last ? 0 : at + 1)}>{last ? t.prayer.restart : t.next}</button>
      </div>
      <SexSwitch />
      <Sources items={step.sources} books={books} />
      {step.sources.some(s => s.kind === 'quran') && <p className="small"><a href={config.quran.url}>{t.quranCredit(config.quran.who, config.quran.version)}</a></p>}
      <Report place={`${guide.id}, ${step.id}`} />
    </Solo>
  )
}
