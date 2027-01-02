'use client'
import Link from './Go'
import {useRouter} from 'next/navigation'
import {useEffect} from 'react'
import type {DuaGroup} from '@/content/schema'
import {STAGES, type Stage} from '@/content/stages'
import {t} from '@/i18n/ru'
import {nextLesson} from '@/progress/next-lesson'
import {useProgress, useReady, useWait} from '@/progress/store'
import {useToday} from '@/progress/useToday'
import {DuaStrip} from './DuaStrip'
import {CityAsk} from './CityAsk'
import {Cub} from './Cub'
import {RamadanStrip} from './RamadanStrip'
import {Hills, Land, SkyBand} from './scene/Land'
import {useSky} from './scene/useSky'
import {Edge, Stages} from './Stages'
import {GoalBar, Stats} from './Tally'
import {TimesBoard, TimesChip} from './Times'
import {InstallStrip} from './install/InstallStrip'
import {LearnStrip, type Due} from './learn/LearnDoor'
import {useTimes} from './useTimes'
import {ZakatStrip} from './zakat/ZakatStrip'

export type LessonLink = {id: string; stage: Stage; title: string; minutes: number; steps: number}

export function Home({lessons, tests, cub, duas, zakat, suras = [], words = []}: {lessons: LessonLink[]; tests: Stage[]; cub?: string; duas: DuaGroup[]; zakat: boolean; suras?: Due[]; words?: Due[]}) {
  const [p] = useProgress(), ready = useReady(), wait = useWait(), router = useRouter(), times = useTimes(), today = useToday()
  useSky(times)
  useEffect(() => { if (ready && !p.met) router.replace('/start/') }, [ready, p.met, router])
  const next = nextLesson(lessons, p), learned = lessons.some(l => p.done[l.id])
  const open = STAGES.filter(s => lessons.some(l => l.stage === s)), later = STAGES.filter(s => !open.includes(s))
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
      <div className="strips"><CityAsk times={times} /><InstallStrip /><LearnStrip suras={suras} words={words} />{duas.length > 0 && <DuaStrip byHour={duas} />}<RamadanStrip times={times} />{zakat && <ZakatStrip />}</div>
      <Stages stages={open} lessons={lessons} tests={tests} p={p} next={next?.id} ready={ready} />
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
