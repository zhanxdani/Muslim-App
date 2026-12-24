'use client'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useEffect} from 'react'
import {STAGES, type Stage} from '@/content/stages'
import {t} from '@/i18n/ru'
import {nextLesson} from '@/progress/next-lesson'
import {useProgress, useReady} from '@/progress/store'
import {streak} from '@/progress/streak'
import {useToday} from '@/progress/useToday'
import {Picture} from './Pose'
import {RamadanStrip} from './RamadanStrip'
import {Hills, Land, SkyBand} from './scene/Land'
import {TrailMap, type Bed} from './scene/Trail'
import {useSky} from './scene/useSky'
import {TimesBoard, TimesChip} from './Times'
import {useTimes} from './useTimes'

export type LessonLink = {id: string; stage: Stage; title: string; minutes: number}

export function Home({lessons, tests, cub}: {lessons: LessonLink[]; tests: Stage[]; cub?: string}) {
  const [p] = useProgress(), ready = useReady(), router = useRouter(), times = useTimes(), today = useToday()
  useSky(times)
  useEffect(() => { if (ready && !p.met) router.replace('/start/') }, [ready, p.met, router])
  const next = nextLesson(lessons, p), days = today ? streak(p.days, today) : 0
  const open = STAGES.filter(s => lessons.some(l => l.stage === s)), later = STAGES.filter(s => !open.includes(s))
  const going = (id: string) => (p.done[id] ? 'done' : id === next?.id ? 'next' : undefined)
  return (
    <div className="home">
      <h1 className="sr">{t.home.title}</h1>
      <SkyBand land="none" className="hero">
        <div className="playful-only"><Land /></div>
        <div className="calm-only"><Hills /></div>
        <div className="wrap">
          <header className="playful-only hello">
            <p className="greeting">{p.start === 'curious' ? t.home.helloCurious : t.home.hello}</p>
            <TimesChip times={times} />
            <p className="chips">{days > 0 && <span>{t.home.streak(days)}</span>}{p.xp > 0 && <span>{t.home.xp(p.xp)}</span>}</p>
          </header>
          <div className="calm-only"><TimesBoard times={times} /></div>
        </div>
        {/* Герой лёгкого вида: детёныш снежного барса. Учится вместе с человеком и не совершает намаз. */}
        {cub && <div className="playful-only cub"><Picture svg={cub} label={t.home.cub} /></div>}
      </SkyBand>
      <div className="wrap">
        <section className="card next">
          {next ? (
            <>
              <p className="small soft">{t.stages[next.stage]}, {t.home.minutes(next.minutes)}</p>
              <h2>{next.title}</h2>
              <Link href={`/urok/${next.id}/`} className="btn">{p.at[next.id] ? t.home.resume : t.home.begin}</Link>
            </>
          ) : lessons.length ? <><h2>{t.home.allDone}</h2><p>{t.home.allDoneText}</p></> : <><h2>{t.home.none}</h2><p>{t.home.noneText}</p></>}
        </section>
      </div>
      <RamadanStrip times={times} />
      {open.map(stage => {
        const own = lessons.filter(l => l.stage === stage), done = own.filter(l => p.done[l.id]).length
        return (
          <section key={stage} aria-labelledby={`s-${stage}`} className="world" data-stage={stage}>
            <Edge />
            <div className="wrap">
              <div className="stage-head"><h2 id={`s-${stage}`}>{t.stages[stage]}</h2><p>{t.home.lessonsDone(done, own.length)}</p></div>
              <TrailMap bed={BEDS[stage]}
                stops={own.map((l, i) => (
                  <Link key={l.id} href={`/urok/${l.id}/`} data-state={going(l.id)}>
                    <span className="dot" aria-hidden="true">{p.done[l.id] ? '✓' : i + 1}</span>
                    <span>{l.title}{p.done[l.id] && <span className="sr">, {t.home.passed}</span>}</span>
                  </Link>
                ))}
                goal={tests.includes(stage) && (
                  <Link href={`/stupen/${stage}/proverka/`} data-state={p.tests[stage] ? 'done' : undefined}>
                    <span className="dot" aria-hidden="true">{p.tests[stage] ? '✓' : <svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 3 6.500 7 .9-5.100 4.900 1.300 7L12 17.900 5.800 21.300l1.300-7L2 9.400l7-.9z" /></svg>}</span>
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
