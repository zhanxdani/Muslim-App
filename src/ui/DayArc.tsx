import {useId} from 'react'
import {t} from '@/i18n/ru'
import {minuteOf, toMinutes, type DayTimes, type NextPrayer} from '@/times/next'

/** Дуга от восхода до магриба. Ночью солнца на ней нет. */
export function DayArc({day, clock, next}: {day: DayTimes; clock: string; next: NextPrayer}) {
  const k = useId(), from = minuteOf(day, 'sunrise'), to = minuteOf(day, 'maghrib'), plain = toMinutes(clock)
  // закат после полуночи: первые минуты новых суток относятся к этой же дуге
  const now = plain < from && plain + 1440 < to ? plain + 1440 : plain
  const point = (minute: number) => { const k = ((minute - from) / (to - from)) * Math.PI; return [130 - 104 * Math.cos(k), 112 - 92 * Math.sin(k)].map(n => Math.round(n * 10) / 10) as [number, number] }
  const light = now >= from && now < to, sun = point(now), noon = point(minuteOf(day, 'dhuhr')), asr = point(minuteOf(day, 'asr'))
  return (
    <svg className="arc" viewBox="0 0 260 138" role="img" aria-label={t.times.arc(clock, t.prayers[next.id], next.at)}>
      <path d="M26 112A104 92 0 0 1 234 112" fill="none" stroke="var(--line)" strokeWidth="4" strokeDasharray="1 9" strokeLinecap="round" />
      {light && <path d={`M26 112A104 92 0 0 1 ${sun[0]} ${sun[1]}`} fill="none" stroke="var(--brand)" strokeWidth="4" strokeLinecap="round" />}
      <path d="M8 112h244" stroke="var(--line)" />
      {[noon, asr].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="var(--s2)" stroke="var(--ink)" strokeWidth="2" />)}
      {light && <><radialGradient id={k}><stop offset=".25" style={{stopColor: 'var(--halo)', stopOpacity: .9}} /><stop offset="1" style={{stopColor: 'var(--halo)', stopOpacity: 0}} /></radialGradient><circle cx={sun[0]} cy={sun[1]} r="34" fill={`url(#${k})`} /></>}
      {light && <circle cx={sun[0]} cy={sun[1]} r="13" fill="var(--orb)" />}
      <g fill="var(--soft)" fontSize="13">
        <text x="8" y="131">{day.sunrise}</text><text x="252" y="131" textAnchor="end">{day.maghrib}</text>
        <text x={noon[0] - 8} y={noon[1] - 11} textAnchor="end">{t.prayers.dhuhr}</text><text x={asr[0] + 11} y={asr[1] - 5}>{t.prayers.asr}</text>
      </g>
    </svg>
  )
}
