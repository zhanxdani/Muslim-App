'use client'
import Link from './Go'
import {useRouter} from 'next/navigation'
import {useEffect, type CSSProperties} from 'react'
import type {DuaGroup} from '@/content/schema'
import {STAGES, type Stage} from '@/content/stages'
import {t} from '@/i18n/ru'
import {nextLesson} from '@/progress/next-lesson'
import {useProgress, useReady, useWait} from '@/progress/store'
import {useToday} from '@/progress/useToday'
import {DuaStrip} from './DuaStrip'
import {Cub} from './Cub'
import {RamadanStrip} from './RamadanStrip'
import {Hills, Land, SkyBand} from './scene/Land'
import {TrailMap, type Bed} from './scene/Trail'
import {useSky} from './scene/useSky'
import {GoalBar, Stats} from './Tally'
import {TimesBoard, TimesChip} from './Times'
import {useTimes} from './useTimes'
import {ZakatStrip} from './zakat/ZakatStrip'

export type LessonLink = {id: string; stage: Stage; title: string; minutes: number; steps: number}

export function Home({lessons, tests, cub, duas, zakat}: {lessons: LessonLink[]; tests: Stage[]; cub?: string; duas: DuaGroup[]; zakat: boolean}) {
  const [p] = useProgress(), ready = useReady(), wait = useWait(), router = useRouter(), times = useTimes(), today = useToday()
  useSky(times)
  useEffect(() => { if (ready && !p.met) router.replace('/start/') }, [ready, p.met, router])
  const next = nextLesson(lessons, p), learned = lessons.some(l => p.done[l.id])
  const open = STAGES.filter(s => lessons.some(l => l.stage === s)), later = STAGES.filter(s => !open.includes(s))
  const going = (id: string) => (p.done[id] ? 'done' : id === next?.id ? 'next' : undefined)
  return (
    <div className="home">
      <h1 className="sr">{t.home.title}</h1>
      <SkyBand shared className="hero" view={<><div className="playful-only"><Land /></div><div className="calm-only"><Hills /></div></>}>
        <div className="wrap">
          <header className="playful-only hello">
            <p className="greeting" data-wait={wait}>{p.start === 'curious' ? t.home.helloCurious : t.home.hello}</p>
            <TimesChip times={times} />
            <Stats p={p} today={today} />
          </header>
          <div className="calm-only"><TimesBoard times={times} /></div>
        </div>
        {/* Герой лёгкого вида: детёныш снежного барса. Учится вместе с человеком и не совершает намаз. */}
        {cub && <Cub svg={cub} label={t.home.cub} />}
      </SkyBand>
      <div className="wrap">
        <section className="card next" data-wait={wait}>
          {next ? (
            <>
              <p className="small soft">{t.stages[next.stage]}, {t.home.minutes(next.minutes)}</p>
              <h2>{next.title}</h2>
              <Link href={`/urok/${next.id}/`} className="btn">{p.at[next.id] ? t.home.resume : t.home.begin}</Link>
            </>
          ) : lessons.length ? <><h2>{t.home.allDone}</h2><p>{t.home.allDoneText}</p></> : <><h2>{t.home.none}</h2><p>{t.home.noneText}</p></>}
          {(learned || !ready) && <Link href="/povtorenie/" className={next ? 'again' : 'btn'}>{next && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.500-3.500M4 4v4h4M4 13a8 8 0 0 0 14.500 3.500M20 20v-4h-4" /></svg>}{t.home.review}</Link>}
          <div className="playful-only"><GoalBar p={p} today={today} /></div>
        </section>
      </div>
      <div className="strips">{duas.length > 0 && <DuaStrip byHour={duas} />}<RamadanStrip times={times} />{zakat && <ZakatStrip />}</div>
      {t.lang.note && <div className="wrap lang-note"><p className="note">{t.lang.note}</p></div>}
      {open.map(stage => {
        const own = lessons.filter(l => l.stage === stage), done = own.filter(l => p.done[l.id]).length
        return (
          <section key={stage} aria-labelledby={`s-${stage}`} className="world" data-stage={stage}>
            <Edge />
            <div className="wrap">
              <div className="stage-head"><h2 id={`s-${stage}`}>{t.stages[stage]}</h2><p data-wait={wait}>{t.home.lessonsDone(done, own.length)}</p></div>
              <TrailMap bed={BEDS[stage]}
                stops={own.map((l, i) => (
                  <Link key={l.id} href={`/urok/${l.id}/`} data-state={going(l.id)}>
                    <span className="dot" aria-hidden="true" data-wait={wait} style={{'--part': `${((p.at[l.id] ?? 0) / l.steps) * 100}%`} as CSSProperties}>{p.done[l.id] ? '✓' : i + 1}{l.id === next?.id && <i className="tag">{p.at[l.id] ? t.home.goOn : t.home.go}</i>}</span>
                    <span>{l.title}{p.done[l.id] && <span className="sr">, {t.home.passed}</span>}</span>
                  </Link>
                ))}
                goal={tests.includes(stage) && (
                  <Link href={`/stupen/${stage}/proverka/`} data-state={p.tests[stage] ? 'done' : undefined}>
                    <span className="dot" aria-hidden="true" data-wait={wait}>{p.tests[stage] ? '✓' : <svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 3 6.500 7 .9-5.100 4.900 1.300 7L12 17.900 5.800 21.300l1.300-7L2 9.400l7-.9z" /></svg>}</span>
                    <span>{p.tests[stage] ? t.home.testPassed : t.home.test}</span>
                  </Link>
                )} />
            </div>
          </section>
        )
      })}
      {later.length > 0 && <section aria-labelledby="soon" className="world" data-stage="soon">
        <Edge />
        <div className="wrap">
          <h2 id="soon">{t.home.soonTitle}</h2>
          <ul className="soon">{later.map(s => <li key={s}><span>{t.stages[s]}</span><span className="small">{t.home.soon}</span></li>)}</ul>
        </div>
      </section>}
    </div>
  )
}
/** У каждой ступени своя дорога. */
const BEDS: Record<Stage, Bed> = {intro: 'path', faith: 'rocks', purity: 'river', prayer: 'carpet', life: 'street'}
/** Волнистый край земли между ступенями. */
const Edge = () => <svg className="edge" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V34C180 4 360 0 560 20s380 34 560 14 220-28 320-20v46z" /></svg>
