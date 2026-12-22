'use client'
import Link from 'next/link'
import {useEffect, useRef, useState} from 'react'
import type {Marked} from '@/content/load'
import type {Book, Lesson} from '@/content/schema'
import {t} from '@/i18n/ru'
import {completeLesson, saveSpot, useProgress} from '@/progress/store'
import {localDay} from '@/progress/streak'
import {BySexText, SexSwitch} from './BySexText'
import {DraftBadge} from './DraftBadge'
import {Picture, Pose, type Art} from './Pose'
import {QuranCredit} from './QuranCredit'
import {QuestionRun} from './QuestionRun'
import {Report} from './Report'
import {Solo} from './Solo'
import {Sources, sourceText} from './Sources'

export function LessonPlayer({lesson, books, art}: {lesson: Marked<Lesson>; books: Book[]; art: Art}) {
  const [p, update] = useProgress()
  const [step, setStep] = useState<number | null>(null)
  const [asked, setAsked] = useState({n: 0, of: lesson.questions.length})
  const [end, setEnd] = useState<{fresh: boolean} | null>(null)
  const head = useRef<HTMLHeadingElement>(null)
  const count = lesson.cards.length
  const at = Math.min(step ?? p.at[lesson.id] ?? 0, count)
  const card = lesson.cards[at]

  const go = (n: number) => {
    if (n < 0 || n > count) return
    setStep(n)
    update(p => saveSpot(p, lesson.id, n))
  }
  useEffect(() => { if (step !== null) head.current?.focus() }, [step])
  useEffect(() => {
    if (!card) return
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.key === 'ArrowRight') go(at + 1)
      if (e.key === 'ArrowLeft') go(at - 1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const finish = () => {
    setEnd({fresh: !p.done[lesson.id]})
    update(p => completeLesson(p, lesson.id, localDay()))
  }

  const total = count + asked.of, now = end ? total : at + (card ? 0 : asked.n)
  return (
    <Solo closeLabel={t.lesson.close} step={now} total={total} label={t.lesson.progress(now, total)}>
      <h1 className="kicker">{lesson.title}</h1>
      <DraftBadge approved={lesson.approved} review={lesson.review} />
      {end ? (
        <section className="card finish">
          <h2 ref={el => el?.focus()} tabIndex={-1}>{t.lesson.done}</h2>
          {end.fresh && <p className="xp playful-only">{t.lesson.xp(10)}</p>}
          <Sources items={[...lesson.cards, ...lesson.questions].flatMap(x => x.sources)} books={books} />
          <Report place={lesson.id} />
          <Link href="/" className="btn wide">{t.lesson.finish}</Link>
        </section>
      ) : card ? (
        <>
          <article className="card">
            {card.assetId && <div className="poses"><Picture svg={art[card.assetId]!} label={card.title} /></div>}
            {card.pose && <Pose id={card.pose} sex={p.sex} art={art} title={card.title} />}
            <h2 ref={head} tabIndex={-1}>{card.title}</h2>
            <p>{card.body}</p>
            {card.ayah && (
              <blockquote className="ayah">
                <p className="arabic" lang="ar" dir="rtl">{card.ayah.arabic}</p>
                <p className="lines">{card.ayah.translation}</p>
                <footer className="small">{sourceText({kind: 'quran', ...card.ayah}, books)}</footer>
              </blockquote>
            )}
            {card.bySex && <BySexText text={card.bySex} />}
            {(card.bySex || card.pose) && <SexSwitch />}
            {card.why && <p className="why"><b>{t.lesson.why}</b> {card.why}</p>}
          </article>
          <div className="pager">
            <button type="button" className="btn quiet" onClick={() => go(at - 1)} disabled={at === 0}>{t.back}</button>
            <button type="button" className="btn" onClick={() => go(at + 1)}>{t.next}</button>
          </div>
          {card.ayah && <QuranCredit />}
          <Report place={`${lesson.id}, ${card.id}`} />
        </>
      ) : (
        <QuestionRun questions={lesson.questions} repeatWrong onStep={(n, of) => setAsked({n, of})} onFinish={finish} />
      )}
    </Solo>
  )
}
