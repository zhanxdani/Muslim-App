import {t} from '@/i18n/ru'
import {toMinutes, type DayTimes, type NextPrayer} from '@/times/next'

/** Дуга от восхода до магриба. Ночью солнца на ней нет. */
export function DayArc({day, clock, next}: {day: DayTimes; clock: string; next: NextPrayer}) {
  const from = toMinutes(day.sunrise), to = toMinutes(day.maghrib)
  const point = (time: string) => { const k = ((toMinutes(time) - from) / (to - from)) * Math.PI; return [130 - 104 * Math.cos(k), 112 - 92 * Math.sin(k)].map(n => Math.round(n * 10) / 10) as [number, number] }
  const light = clock >= day.sunrise && clock < day.maghrib, sun = point(clock), noon = point(day.dhuhr), asr = point(day.asr)
  return (
    <svg className="arc" viewBox="0 0 260 138" role="img" aria-label={t.times.arc(clock, t.prayers[next.id], next.at)}>
      <path d="M26 112A104 92 0 0 1 234 112" fill="none" stroke="var(--line)" strokeWidth="3" />
      {light && <path d={`M26 112A104 92 0 0 1 ${sun[0]} ${sun[1]}`} fill="none" stroke="var(--brand)" strokeWidth="3" />}
      <path d="M8 112h244" stroke="var(--line)" />
      {[noon, asr].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="var(--bg)" stroke="var(--ink)" strokeWidth="2" />)}
      {light && <circle cx={sun[0]} cy={sun[1]} r="10" fill="#ffd97a" stroke="#c98a00" strokeWidth="1" />}
      <g fill="var(--soft)" fontSize="13">
        <text x="8" y="131">{day.sunrise}</text><text x="252" y="131" textAnchor="end">{day.maghrib}</text>
        <text x={noon[0] - 8} y={noon[1] - 11} textAnchor="end">{t.prayers.dhuhr}</text><text x={asr[0] + 11} y={asr[1] - 5}>{t.prayers.asr}</text>
      </g>
    </svg>
  )
}
