'use client'
import {useEffect, useRef, useState, type CSSProperties} from 'react'
import type {LessonLink} from './Today'
import type {Stage} from '@/content/stages'
import {t} from '@/i18n/ru'
import type {Progress} from '@/progress/store'
import Link from 'next/link'
import {TrailMap, Vista, type Bed} from './scene/Trail'

/** Что человек сам раскрыл или свернул, пока сайт открыт: вернётся из урока и увидит дорогу там же, где оставил. */
const turned = new Map<Stage, boolean>()

/** Ступени на «Пути». Раскрыта та, где человек сейчас, остальные свёрнуты в полоски: иначе страница в девять экранов. */
export function Stages({stages, lessons, tests, p, next, ready}: {stages: Stage[]; lessons: LessonLink[]; tests: Stage[]; p: Progress; next?: string; ready: boolean}) {
  const [, redraw] = useState(0), now = lessons.find(l => l.id === next)?.stage
  return stages.map(stage => {
    // пока прогресс не прочитан, неизвестно, где человек: свёрнуты все
    const open = ready && (turned.get(stage) ?? stage === now)
    return <World key={stage} stage={stage} own={lessons.filter(l => l.stage === stage)} test={tests.includes(stage)} p={p} next={next} ready={ready} open={open} turn={() => { turned.set(stage, !open); redraw(n => n + 1) }} />
  })
}
function World({stage, own, test, p, next, ready, open, turn}: {stage: Stage; own: LessonLink[]; test: boolean; p: Progress; next?: string; ready: boolean; open: boolean; turn: () => void}) {
  const wait = ready ? 'no' : 'yes', done = own.filter(l => p.done[l.id]).length, passed = !!p.tests[stage], box = useRef<HTMLElement>(null), [tapped, setTapped] = useState(false)
  // раскрыли полоску внизу экрана: подвигаем её наверх, чтобы было видно дорогу, а не только название
  useEffect(() => { const e = box.current; if (tapped && open && e && e.getBoundingClientRect().top > innerHeight * .35) e.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}) }, [tapped, open])
  const going = (id: string) => (p.done[id] ? 'done' : id === next ? 'next' : undefined)
  return (
    <section ref={box} aria-labelledby={`s-${stage}`} className="world" data-stage={stage} data-open={open || undefined} data-tapped={tapped || undefined}>
      <Edge />
      <div className="wrap">
        <div className="stage-head">
          <h2 id={`s-${stage}`}><button type="button" aria-expanded={open} aria-controls={`r-${stage}`} onClick={() => { setTapped(true); turn() }}>{t.stages[stage]}</button></h2>
          <p data-wait={wait}>{passed && !open ? <><i className="tick" aria-hidden="true">✓</i>{t.home.stageDone}</> : t.home.lessonsDone(done, own.length)}{!passed && done > 0 && <i className="walked" aria-hidden="true" style={{'--part': `${(done / own.length) * 100}%`} as CSSProperties} />}</p>
          {ready && !open && test && !passed && done === own.length && <Link href={`/stupen/${stage}/proverka/`} className="btn to-test">{t.home.test}</Link>}
          <svg className="turn-sign" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9.500l6 6 6-6" /></svg>
        </div>
        {!open && <Vista bed={BEDS[stage]} />}
        <div id={`r-${stage}`} className="road" hidden={!open}>
          <TrailMap bed={BEDS[stage]}
            stops={own.map((l, i) => (
              <Link key={l.id} href={`/urok/${l.id}/`} data-state={going(l.id)}>
                <span className="dot" aria-hidden="true" data-wait={wait} style={{'--part': `${((p.at[l.id] ?? 0) / l.steps) * 100}%`} as CSSProperties}>{p.done[l.id] ? '✓' : i + 1}{l.id === next && <i className="tag">{p.at[l.id] ? t.home.goOn : t.home.go}</i>}</span>
                <span>{l.title}{p.done[l.id] && <span className="sr">, {t.home.passed}</span>}</span>
              </Link>
            ))}
            goal={test && (
              <Link href={`/stupen/${stage}/proverka/`} data-state={passed ? 'done' : undefined}>
                <span className="dot" aria-hidden="true" data-wait={wait}>{passed ? '✓' : <svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 3 6.500 7 .9-5.100 4.900 1.300 7L12 17.900 5.800 21.300l1.300-7L2 9.400l7-.9z" /></svg>}</span>
                <span>{passed ? t.home.testPassed : t.home.test}</span>
              </Link>
            )} />
        </div>
      </div>
    </section>
  )
}
/** У каждой ступени своя дорога. */
const BEDS: Record<Stage, Bed> = {intro: 'path', faith: 'rocks', purity: 'river', prayer: 'carpet', life: 'street'}
/** Волнистый край земли между ступенями. */
export const Edge = () => <svg className="edge" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V34C180 4 360 0 560 20s380 34 560 14 220-28 320-20v46z" /></svg>
