'use client'
import Link from 'next/link'
import {lessonsHome} from './from'
import {useState} from 'react'
import type {Marked} from '@/content/load'
import type {Book, StageTest} from '@/content/schema'
import {t} from '@/i18n/ru'
import {passTest, useProgress, type Progress} from '@/progress/store'
import {localDay} from '@/progress/streak'
import {DraftBadge} from './DraftBadge'
import {Finish} from './Finish'
import {QuestionRun} from './QuestionRun'
import {Solo} from './Solo'
import {Sources} from './Sources'

export function StageTestPlayer({test, books, cub, quran = false}: {test: Marked<StageTest>; books: Book[]; cub?: string; quran?: boolean}) {
  const [p, update] = useProgress(), [was, setWas] = useState<Progress>(p)
  const [run, setRun] = useState(0), [n, setN] = useState(0), [right, setRight] = useState<number | null>(null)
  const total = test.questions.length, now = right === null ? n : total
  const sources = <Sources items={test.questions.flatMap(q => q.sources)} books={books} from={quran ? '' : undefined} />
  return (
    <Solo stage={test.stage} closeLabel={t.test.close} step={now} total={total} label={t.test.progress(Math.min(now + 1, total), total)}>
      <div className="row head"><h1 className="kicker">{t.test.title(t.stages[test.stage])}</h1><DraftBadge approved={test.approved} review={test.review} /></div>
      {right === null ? (
        <QuestionRun key={run} questions={test.questions} repeatWrong={false} cub={cub} onStep={setN} onFinish={firsts => { const right = firsts.filter(Boolean).length; setWas(p); setRight(right); update(p => passTest(p, test.stage, right, localDay())) }} />
      ) : right >= 8 ? (
        <Finish title={t.test.passed} text={<p>{t.test.score(right)}</p>} was={was} cub={cub} action={t.test.finish}>{sources}</Finish>
      ) : (
        <section className="card finish">
          <h2 ref={el => el?.focus()} tabIndex={-1}>{t.test.failed}</h2>
          <p>{t.test.score(right)} {t.test.need}</p>
          <button type="button" className="btn wide" onClick={() => { setRight(null); setN(0); setRun(run + 1) }}>{t.test.again}</button>
          <Link href={lessonsHome()} className="btn quiet wide">{t.test.finish}</Link>
          {sources}
        </section>
      )}
    </Solo>
  )
}
