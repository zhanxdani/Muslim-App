'use client'
import Link from './Go'
import {lessonsHome} from './from'
import {useRef, ViewTransition, type MouseEvent, type ReactNode} from 'react'

const MOVE = {right: 'go-right', left: 'go-left', in: 'open', out: 'shut', default: 'soft'}

/** Экран без меню: урок, проверка ступени, намаз по шагам. */
export function Solo({stage, closeHref = lessonsHome(), closeLabel, step, total, label, tools, children}: {stage?: string; closeHref?: string; closeLabel: string; step?: number; total?: number; label?: string; tools?: ReactNode; children: ReactNode}) {
  // второе нажатие двойного касания не должно попасть в кнопку, которая только что появилась под пальцем
  const last = useRef<EventTarget>(null)
  const guard = (e: MouseEvent) => {
    if (e.detail > 1 && e.target !== last.current) { e.preventDefault(); e.stopPropagation() }
    else last.current = e.target
  }
  return (
    <ViewTransition enter={MOVE} exit={MOVE} default="none"><div className="solo" data-stage={stage} onClickCapture={guard}>
      <header>
        <Link href={closeHref} aria-label={closeLabel} className="close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
        </Link>
        {total !== undefined && step !== undefined && (
          <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={step}><i style={{width: `${(step / total) * 100}%`}} /></div>
        )}
        {tools}
      </header>
      <main id="main" className="page">{children}</main>
    </div></ViewTransition>
  )
}
