'use client'
import {STAGES, type Stage} from '@/content/stages'
import {t} from '@/i18n/ru'
import {nextLesson} from '@/progress/next-lesson'
import {useProgress, useReady, useWait} from '@/progress/store'
import {useLessonsFrom} from './from'
import {SkyBand} from './scene/Land'
import {Edge, Stages} from './Stages'
import {useWelcome, type LessonLink} from './Today'

/** «Путь»: все ступени и дорога уроков. */
export function Road({lessons, tests}: {lessons: LessonLink[]; tests: Stage[]}) {
  const [p] = useProgress(), ready = useReady(), wait = useWait(), next = nextLesson(lessons, p)
  useWelcome()
  useLessonsFrom('/put/')
  const open = STAGES.filter(s => lessons.some(l => l.stage === s)), later = STAGES.filter(s => !open.includes(s))
  return (
    <div className="home">
      <SkyBand shared className="top"><div className="wrap"><h1>{t.home.title}</h1><p data-wait={wait}>{lessons.length ? t.today.road(lessons.filter(l => p.done[l.id]).length, lessons.length) : t.home.noneText}</p></div></SkyBand>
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
