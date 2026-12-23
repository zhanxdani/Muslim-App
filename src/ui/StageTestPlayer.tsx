'use client'
import Link from 'next/link'
import {useState} from 'react'
import type {Marked} from '@/content/load'
import type {Book, StageTest} from '@/content/schema'
import {t} from '@/i18n/ru'
import {passTest, updateProgress} from '@/progress/store'
import {localDay} from '@/progress/streak'
import {DraftBadge} from './DraftBadge'
import {QuestionRun} from './QuestionRun'
import {SkyBand} from './scene/Land'
import {Sparks} from './scene/Sparks'
import {Solo} from './Solo'
import {Sources} from './Sources'

export function StageTestPlayer({test, books, quran = false}: {test: Marked<StageTest>; books: Book[]; quran?: boolean}) {
  const [run, setRun] = useState(0), [n, setN] = useState(0), [right, setRight] = useState<number | null>(null)
  const total = test.questions.length, now = right === null ? n : total
  return (
    <Solo stage={test.stage} closeLabel={t.test.close} step={now} total={total} label={t.test.progress(Math.min(now + 1, total), total)}>
      <div className="row head"><h1 className="kicker">{t.test.title(t.stages[test.stage])}</h1><DraftBadge approved={test.approved} review={test.review} /></div>
      {right === null ? (
        <QuestionRun key={run} questions={test.questions} repeatWrong={false} onStep={setN} onFinish={right => { setRight(right); updateProgress(p => passTest(p, test.stage, right, localDay())) }} />
      ) : (
        <section className="card finish">
          {right >= 8 && <SkyBand land="land" className="cheer"><Sparks /></SkyBand>}
          <h2 ref={el => el?.focus()} tabIndex={-1}>{right >= 8 ? t.test.passed : t.test.failed}</h2>
          <p>{t.test.score(right)} {right < 8 && t.test.need}</p>
          {right < 8 && <button type="button" className="btn wide" onClick={() => { setRight(null); setN(0); setRun(run + 1) }}>{t.test.again}</button>}
          <Link href="/" className={right < 8 ? 'btn quiet wide' : 'btn wide'}>{t.test.finish}</Link>
          <Sources items={test.questions.flatMap(q => q.sources)} books={books} from={quran ? '' : undefined} />
        </section>
      )}
    </Solo>
  )
}
