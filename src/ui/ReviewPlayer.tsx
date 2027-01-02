'use client'
import {useState} from 'react'
import type {Book, Question} from '@/content/schema'
import {t} from '@/i18n/ru'
import {pickReview} from '@/progress/review-pick'
import {completeReview, updateProgress, useProgress, useReady, type Progress} from '@/progress/store'
import {localDay} from '@/progress/streak'
import {DraftBadge} from './DraftBadge'
import {Finish} from './Finish'
import Link from 'next/link'
import {QuestionRun} from './QuestionRun'
import {Report} from './Report'
import {Solo} from './Solo'
import {Sources} from './Sources'

/** Вопрос урока с номером, который не повторяется: «урок/вопрос». */
export type Known = Question & {lesson: string; approved: boolean}
type Props = {questions: Known[]; books: Book[]; cub?: string; quran?: boolean}

export function ReviewPlayer(props: Props) {
  const ready = useReady(), [round, setRound] = useState(0)
  if (!ready) return <Solo closeLabel={t.review.close}><h1 className="kicker">{t.review.title}</h1></Solo>
  return <Round key={round} {...props} again={() => setRound(round + 1)} />
}
function Round({questions, books, cub, quran, again}: Props & {again: () => void}) {
  const [p] = useProgress()
  const [set] = useState(() => { const today = localDay(); return pickReview(questions, p, `${today}/${p.reviews[today] ?? 0}`) })
  const [asked, setAsked] = useState({n: 0, of: set.length}), [end, setEnd] = useState<{was: Progress; right: number} | null>(null)
  const finish = (firsts: boolean[]) => {
    const ids = (ok: boolean) => set.filter((_, i) => firsts[i] === ok).map(q => q.id)
    setEnd({was: p, right: firsts.filter(Boolean).length})
    updateProgress(p => completeReview(p, ids(true), ids(false), localDay()))
  }
  const now = end ? asked.of : asked.n
  return (
    <Solo closeLabel={t.review.close} {...(set.length ? {step: now, total: asked.of, label: t.test.progress(Math.min(now + 1, asked.of), asked.of)} : {})}>
      <div className="row head"><h1 className="kicker">{t.review.title}</h1>{set.length > 0 && <DraftBadge approved={set.every(q => q.approved)} review={null} />}</div>
      {!set.length ? (
        <section className="card"><h2>{t.review.none}</h2><p>{t.review.noneText}</p><Link href="/put/" className="btn">{t.review.home}</Link></section>
      ) : end ? (
        <Finish title={t.review.done} was={end.was} cub={cub} text={<p>{t.review.score(end.right, set.length)} {end.was.xp === p.xp && t.review.limit}</p>}
          more={<button type="button" className="btn quiet" onClick={again}>{t.review.again}</button>}>
          <Sources items={set.flatMap(q => q.sources)} books={books} from={quran ? '' : undefined} />
          <Report place={`povtorenie: ${set.map(q => q.id).join(', ')}`} />
        </Finish>
      ) : <QuestionRun questions={set} repeatWrong cub={cub} onStep={(n, of) => setAsked({n, of})} onFinish={finish} />}
    </Solo>
  )
}
