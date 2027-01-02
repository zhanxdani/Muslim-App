'use client'
import {useLayoutEffect, useRef, useState, type MouseEvent} from 'react'
import type {Marked} from '@/content/load'
import type {Book, PrayerGuide} from '@/content/schema'
import {t} from '@/i18n/ru'
import {useProgress} from '@/progress/store'
import {mushaf} from '@/quran/mushaf'
import {Rosary} from './Beads'
import {BySexText, SexSwitch} from './BySexText'
import {DraftBadge} from './DraftBadge'
import Link from 'next/link'
import type {Art} from './Pose'
import {QuranCredit} from './QuranCredit'
import {Report} from './Report'
import {PRAYER_SKY} from './scene/sky'
import {slide} from './slide'
import {Solo} from './Solo'
import {Sources} from './Sources'
import {Figure, FigureTools, LIVE, LOOK, poseBefore, raises} from './stage/Figure'
import {useWakeLock} from './useWakeLock'

export function PrayerPlayer({guide, art, books, quran = false, after = false, learn = {}}: {guide: Marked<PrayerGuide>; art: Art; books: Book[]; quran?: boolean; after?: boolean; learn?: Record<string, string>}) {
  const [{sex}] = useProgress()
  const [at, setAt] = useState(0), [look, setLook] = useState(LOOK)
  const top = useRef<HTMLHeadingElement>(null)
  useWakeLock()
  const {steps} = guide, step = steps[at]!, last = at === steps.length - 1

  useLayoutEffect(() => {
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
    // фигура сама переходит в новую позу, поэтому въезжают только слова
    slide(top.current?.closest(LIVE ? '.say' : '.step') ?? null, n - at)
  }
  useLayoutEffect(() => {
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
    <Solo stage="prayer" closeHref="/namaz/" closeLabel={t.prayer.close} step={at + 1} total={steps.length} label={t.prayer.step(at + 1, steps.length)}>
      <div className="row head"><h1 className="kicker">{guide.title}</h1><DraftBadge approved={guide.approved} review={guide.review} /><p className="small soft">{t.prayer.rakat(step.rakat, guide.rakats)}</p></div>
      <article className="card two step" data-testid="step" onClick={tap}>
        <div className="view" data-sky={PRAYER_SKY[guide.id]}><Figure id={step.pose} sex={sex} art={art} title={step.title} from={poseBefore(steps.map(s => s.pose), at)} finger={raises(step.id)} look={look} hint={at === 0} />{LIVE && <FigureTools look={look} onLook={setLook} />}</div>
        <div className="say">
        <h2 ref={top} tabIndex={-1}>{step.title}</h2>
        <p className="arabic" lang="ar" dir="rtl">{mushaf(step.arabic)}</p>
        <p className="lines"><b>{step.translit}</b></p>
        {step.repeat > 1 && <p className="times">{t.prayer.repeat(step.repeat)}</p>}
        <p className={step.translation.includes('\n') ? 'lines many' : 'lines'}>{step.translation}</p>
        <div className="note"><p>{step.note}</p>{step.bySex && <BySexText text={step.bySex} />}</div>
        {/* «Назад» из занятия вернёт на этот же шаг */}
        {learn[step.id] && <p className="small"><Link href={learn[step.id]!} onClick={e => { e.stopPropagation(); history.replaceState(history.state, '', `#${step.id}`) }}>{t.learn.fromLesson}</Link></p>}
        {last && after && <Link href="/dua/after/" className="after"><Rosary />{t.dua.after}</Link>}
        </div>
      </article>
      <div className="pager sticky">
        <button type="button" className="btn quiet" onClick={() => go(at - 1)} disabled={at === 0}>{t.back}</button>
        <button type="button" className="btn" onClick={() => go(last ? 0 : at + 1)}>{last ? t.prayer.restart : t.next}</button>
      </div>
      <SexSwitch />
      <Sources items={step.sources} books={books} from={quran ? `namaz/${guide.id}/${step.id}` : undefined} />
      {step.sources.some(s => s.kind === 'quran') && <QuranCredit />}
      <Report place={`${guide.id}, ${step.id}`} />
    </Solo>
  )
}
