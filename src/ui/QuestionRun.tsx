'use client'
import {useLayoutEffect, useRef, useState} from 'react'
import type {Question} from '@/content/schema'
import {t} from '@/i18n/ru'
import {slide} from './slide'

type Props = {questions: Question[]; repeatWrong: boolean; onStep?: (n: number, total: number) => void; onFinish: (right: number) => void}

/** Вопросы по одному. repeatWrong: вопрос с ошибкой приходит ещё раз в конце. right считает только первые ответы. */
export function QuestionRun({questions, repeatWrong, onStep, onFinish}: Props) {
  const [queue, setQueue] = useState(() => questions.map((_, i) => i))
  const [at, setAt] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [right, setRight] = useState(0)
  const head = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => { head.current?.focus(); slide(head.current?.parentElement ?? null, 1) }, [at])

  const q = questions[queue[at]!]!
  const answer = (i: number) => {
    if (picked !== null) return
    setPicked(i)
    if (i === q.answer) { if (at < questions.length) setRight(right + 1) }
    else if (repeatWrong) setQueue([...queue, queue[at]!])
  }
  const go = () => {
    if (picked === null) return
    if (at + 1 === queue.length) return onFinish(right)
    onStep?.(at + 1, queue.length)
    setAt(at + 1)
    setPicked(null)
  }
  return (
    <div className="card ask">
      <h2 ref={head} tabIndex={-1}>{q.prompt}</h2>
      <div className="options">
        {q.options.map((o, i) => (
          <button type="button" key={i} className="opt" aria-disabled={picked !== null || undefined} data-mark={picked === null ? undefined : i === q.answer ? 'ok' : i === picked ? 'no' : undefined} onClick={() => answer(i)}>{o}</button>
        ))}
      </div>
      <div role="status">
        {picked !== null && <p><b>{picked === q.answer ? t.question.right : t.question.wrong}</b> {q.explain}{picked !== q.answer && repeatWrong && ` ${t.question.again}`}</p>}
      </div>
      {picked !== null && <button type="button" className="btn wide" onClick={go}>{t.next}</button>}
    </div>
  )
}
