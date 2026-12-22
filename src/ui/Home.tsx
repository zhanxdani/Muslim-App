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
import {TimesBoard, TimesChip} from './Times'
import {useTimes} from './useTimes'

export type LessonLink = {id: string; stage: Stage; title: string; minutes: number}

export function Home({lessons, tests, cub}: {lessons: LessonLink[]; tests: Stage[]; cub?: string}) {
  const [p] = useProgress(), ready = useReady(), router = useRouter(), times = useTimes(), today = useToday()
  useEffect(() => { if (ready && !p.met) router.replace('/start/') }, [ready, p.met, router])
  const next = nextLesson(lessons, p), days = today ? streak(p.days, today) : 0
  const open = STAGES.filter(s => lessons.some(l => l.stage === s))
  return (
    <div className="home page">
      <header className="playful-only hello">
        <p>{p.start === 'curious' ? t.home.helloCurious : t.home.hello}</p>
        <p className="chips">{days > 0 && <span>{t.home.streak(days)}</span>}{p.xp > 0 && <span>{t.home.xp(p.xp)}</span>}</p>
      </header>
      <h1 className="sr">{t.home.title}</h1>
      {/* Герой лёгкого вида: детёныш снежного барса. Учится вместе с человеком и не совершает намаз. */}
      {cub && <div className="playful-only scene"><Picture svg={cub} label={t.home.cub} /></div>}
      <div className="calm-only"><TimesBoard times={times} /></div>
      <section className="card next">
        {next ? (
          <>
            <p className="small soft">{t.stages[next.stage]}, {t.home.minutes(next.minutes)}</p>
            <h2>{next.title}</h2>
            <Link href={`/urok/${next.id}/`} className="btn">{p.at[next.id] ? t.home.resume : t.home.begin}</Link>
          </>
        ) : lessons.length ? <><h2>{t.home.allDone}</h2><p>{t.home.allDoneText}</p></> : <><h2>{t.home.none}</h2><p>{t.home.noneText}</p></>}
      </section>
      <div className="playful-only"><TimesChip times={times} /></div>
      {open.map(stage => {
        const own = lessons.filter(l => l.stage === stage)
        return (
          <section key={stage} aria-labelledby={`s-${stage}`}>
            <div className="stage-head"><h2 id={`s-${stage}`}>{t.stages[stage]}</h2><span className="soft small">{t.home.lessonsDone(own.filter(l => p.done[l.id]).length, own.length)}</span></div>
            <ol className="trail">
              {own.map((l, i) => (
                <li key={l.id}>
                  <Link href={`/urok/${l.id}/`} data-state={p.done[l.id] ? 'done' : l.id === next?.id ? 'next' : undefined}>
                    <span className="dot" aria-hidden="true">{p.done[l.id] ? '✓' : i + 1}</span>
                    <span>{l.title}{p.done[l.id] && <span className="sr">, {t.home.passed}</span>}</span>
                  </Link>
                </li>
              ))}
            </ol>
            {tests.includes(stage) && <Link href={`/stupen/${stage}/proverka/`} className="btn quiet">{p.tests[stage] ? `✓ ${t.home.testPassed}` : t.home.test}</Link>}
          </section>
        )
      })}
      <section aria-labelledby="soon">
        <h2 id="soon">{t.home.soonTitle}</h2>
        <ul className="soon">{STAGES.filter(s => !open.includes(s)).map(s => <li key={s}><span>{t.stages[s]}</span><span className="soft small">{t.home.soon}</span></li>)}</ul>
      </section>
    </div>
  )
}
