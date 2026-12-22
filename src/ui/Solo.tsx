import Link from 'next/link'
import type {ReactNode} from 'react'

/** Экран без меню: урок, проверка ступени, намаз по шагам. */
export function Solo({closeHref = '/', closeLabel, step, total, label, children}: {closeHref?: string; closeLabel: string; step?: number; total?: number; label?: string; children: ReactNode}) {
  return (
    <div className="solo">
      <header>
        <Link href={closeHref} aria-label={closeLabel} className="close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
        </Link>
        {total !== undefined && step !== undefined && (
          <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={step}><i style={{width: `${(step / total) * 100}%`}} /></div>
        )}
      </header>
      <main id="main" className="page">{children}</main>
    </div>
  )
}
