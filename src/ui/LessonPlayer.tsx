'use client'
import Link from 'next/link'
import {useLayoutEffect, useRef, useState} from 'react'
import type {Marked} from '@/content/load'
import type {Book, Lesson} from '@/content/schema'
import {t} from '@/i18n/ru'
import {completeLesson, saveSpot, useProgress, useWait, type Progress} from '@/progress/store'
import {localDay} from '@/progress/streak'
import {mushaf} from '@/quran/mushaf'
import {articleUrl, type Ref} from '@/wiki/links'
import {BySexText, SexSwitch} from './BySexText'
import {DraftBadge} from './DraftBadge'
import {Finish} from './Finish'
import {Picture, type Art} from './Pose'
import {QuranCredit} from './QuranCredit'
import {QuestionRun} from './QuestionRun'
import {Report} from './Report'
import {SkyBand} from './scene/Land'
import {slide} from './slide'
import {Solo} from './Solo'
import {QuranLink, Sources} from './Sources'
import {Figure, LIVE} from './stage/Figure'

/** Пока человек идёт по уроку, над пейзажем проходит день. */
const DAY = ['fajr', 'day', 'asr', 'maghrib', 'isha'] as const

export function LessonPlayer({lesson, books, art, quran = false, articles = [], learn}: {lesson: Marked<Lesson>; books: Book[]; art: Art; quran?: boolean; articles?: Ref[]; learn?: string}) {
  const [p, update] = useProgress(), wait = useWait()
  const [step, setStep] = useState<number | null>(null)
  const [asked, setAsked] = useState({n: 0, of: lesson.questions.length})
  const [end, setEnd] = useState<{was: Progress} | null>(null)
  const head = useRef<HTMLHeadingElement>(null), sheet = useRef<HTMLElement>(null), way = useRef(1)
  const count = lesson.cards.length, from = quran ? `urok/${lesson.id}` : undefined
  const at = Math.min(step ?? p.at[lesson.id] ?? 0, count)
  const card = lesson.cards[at], cub = art['hero-cub']

  const go = (n: number) => {
    if (n < 0 || n > count) return
    way.current = n - at
    setStep(n)
    update(p => saveSpot(p, lesson.id, n))
  }
  // в соседних карточках с позой фигура одна и та же: она переходит из позы в позу, а въезжают только слова
  const same = LIVE && !!card?.pose && !!lesson.cards[at - way.current]?.pose
  useLayoutEffect(() => { if (step !== null) { head.current?.focus({preventScroll: same}); slide((same && sheet.current?.querySelector('.say')) || sheet.current, way.current) } }, [step])
  useLayoutEffect(() => {
    if (!card) return
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.key === 'ArrowRight') go(at + 1)
      if (e.key === 'ArrowLeft') go(at - 1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const finish = (firsts: boolean[]) => {
    setEnd({was: p})
    update(p => completeLesson(p, lesson.id, localDay(), lesson.questions.filter((_, i) => !firsts[i]).map(q => `${lesson.id}/${q.id}`)))
  }

  const total = count + asked.of, now = end ? total : at + (card ? 0 : asked.n)
  return (
    <Solo stage={lesson.stage} closeLabel={t.lesson.close} step={now} total={total} label={t.lesson.progress(now, total)}>
      <div className="row head"><h1 className="kicker">{lesson.title}</h1><DraftBadge approved={lesson.approved} review={lesson.review} /></div>
      {end ? (
        <Finish title={t.lesson.done} was={end.was} cub={cub} more={learn && <Link href={learn} className="btn quiet">{t.learn.fromLesson}</Link>}>
          {articles.length > 0 && <section><h3>{t.wiki.more}</h3><ul className="often">{articles.map(a => <li key={a.id}><Link href={articleUrl(a.id)}>{a.title}</Link></li>)}</ul></section>}
          <Sources items={[...lesson.cards, ...lesson.questions].flatMap(x => x.sources)} books={books} from={from} />
          <Report place={lesson.id} />
        </Finish>
      ) : card ? (
        <>
          <article className="card two" key={LIVE && card.pose ? 'pose' : card.id} ref={sheet} data-wait={wait}>
            <div className={card.pose ? 'view floor' : 'view'}>
            {card.assetId && <div className="poses"><Picture svg={art[card.assetId]!} label={card.title} /></div>}
            {card.pose && <Figure id={card.pose} sex={p.sex} art={art} title={card.title} />}
            {!card.assetId && !card.pose && (lesson.stage === 'purity' ? <SkyBand land="river" className="brook" /> : <SkyBand land="land" sky={DAY[Math.floor((at * DAY.length) / count)]} />)}
            </div>
            <div className="say">
            <h2 ref={head} tabIndex={-1}>{card.title}</h2>
            <p>{card.body}</p>
            {card.ayah && (
              <blockquote className="ayah">
                <p className="arabic" lang="ar" dir="rtl">{mushaf(card.ayah.arabic)}</p>
                <p className="lines">{card.ayah.translation}</p>
                <footer className="small"><QuranLink {...card.ayah} from={from} /></footer>
              </blockquote>
            )}
            {card.bySex && <BySexText text={card.bySex} />}
            {(card.bySex || card.pose) && <SexSwitch />}
            {card.why && <p className="why"><b>{t.lesson.why}</b> {card.why}</p>}
            </div>
          </article>
          <div className="pager sticky">
            <button type="button" className="btn quiet" onClick={() => go(at - 1)} disabled={at === 0}>{t.back}</button>
            <button type="button" className="btn" onClick={() => go(at + 1)}>{t.next}</button>
          </div>
          {card.ayah && <QuranCredit />}
          <Report place={`${lesson.id}, ${card.id}`} />
        </>
      ) : (
        <QuestionRun questions={lesson.questions} repeatWrong cub={cub} onStep={(n, of) => setAsked({n, of})} onFinish={finish} />
      )}
    </Solo>
  )
}
