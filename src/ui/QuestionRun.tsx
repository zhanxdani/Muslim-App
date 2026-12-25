'use client'
import {type CSSProperties, useLayoutEffect, useRef, useState} from 'react'
import type {Question} from '@/content/schema'
import {t} from '@/i18n/ru'
import {slide} from './slide'

const PIPS = [0, 1, 2, 3, 4]
type Props = {questions: Question[]; repeatWrong: boolean; cub?: string; onStep?: (n: number, total: number) => void; onFinish: (firsts: boolean[]) => void}

/** Вопросы по одному. repeatWrong: вопрос с ошибкой приходит ещё раз в конце. firsts: верен ли первый ответ на каждый вопрос. */
export function QuestionRun({questions, repeatWrong, cub, onStep, onFinish}: Props) {
  const [queue, setQueue] = useState(() => questions.map((_, i) => i))
  const [at, setAt] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [firsts, setFirsts] = useState<boolean[]>([])
  const [run, setRun] = useState(0)
  const head = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => { head.current?.focus(); slide(head.current?.parentElement ?? null, 1) }, [at])

  const q = questions[queue[at]!]!, ok = picked === q.answer, streak = run === 3 || (run > 0 && run % 5 === 0)
  const answer = (i: number) => {
    if (picked !== null) return
    const right = i === q.answer
    setPicked(i)
    setRun(right ? run + 1 : 0)
    if (at < questions.length) setFirsts([...firsts, right])
    if (!right && repeatWrong) setQueue([...queue, queue[at]!])
  }
  const go = () => {
    if (picked === null) return
    if (at + 1 === queue.length) return onFinish(firsts)
    onStep?.(at + 1, queue.length)
    setAt(at + 1)
    setPicked(null)
  }
  return (
    <>
      <div className="card ask">
        <h2 ref={head} tabIndex={-1}>{q.prompt}</h2>
        <div className="options">
          {q.options.map((o, i) => (
            <button type="button" key={i} className="opt" aria-disabled={picked !== null || undefined} data-mark={picked === null ? undefined : i === q.answer ? 'ok' : i === picked ? 'no' : undefined} onClick={() => answer(i)}>{o}</button>
          ))}
        </div>
      </div>
      {/* Ответ приходит листом снизу: «Дальше» всегда на одном месте. */}
      <div className="tell" data-mark={picked === null ? undefined : ok ? 'ok' : 'no'}>
        <div role="status">
          {picked !== null && (
            <>
              <p className="tell-head">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ok ? 'M6 12.500l4 4 8-9' : 'M12 6v7M12 17.500v.1'} /></svg>
                <b>{ok ? t.question.right : t.question.wrong}</b>
                {ok && streak && <span className="run">{t.question.run(run)}</span>}
              </p>
              <p>{q.explain}{!ok && repeatWrong && ` ${t.question.again}`}</p>
            </>
          )}
        </div>
        {picked !== null && <button type="button" className="btn" onClick={go}>{t.next}</button>}
        {/* Барс рядом с первого вопроса: смотрит, радуется верному ответу, на ошибку думает вместе с человеком. Не торопит и не стыдит. */}
        {cub && (
          <div className="peek playful-only" aria-hidden="true" data-mood={picked === null ? undefined : ok ? 'glad' : 'kind'} data-big={ok && streak ? '' : undefined}>
            <div dangerouslySetInnerHTML={{__html: cub}} />
            {ok && PIPS.map(i => <i className="pip" key={`${at}-${i}`} style={{'--i': i} as CSSProperties} />)}
          </div>
        )}
      </div>
    </>
  )
}
