import type {CSSProperties} from 'react'

/** Полоса «сколько из скольки». was: с какой доли она вырастает. */
export function Meter({label, value, from = 0, to, was}: {label?: string; value: number; from?: number; to: number; was?: number}) {
  const share = (x: number) => `${Math.max(0, Math.min(1, (x - from) / (to - from || 1))) * 100}%`
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuemin={from} aria-valuemax={to} aria-valuenow={Math.min(value, to)}>
      <i className={was === undefined ? undefined : 'grow'} style={{width: share(value), '--was': was === undefined ? undefined : share(was)} as CSSProperties} />
    </div>
  )
}
