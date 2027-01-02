'use client'
import Link from 'next/link'
import {t} from '@/i18n/ru'
import {levelOf, useWait, xpToday, type Progress} from '@/progress/store'
import {streak, week} from '@/progress/streak'
import {Meter} from './Meter'

export const STAR8 = 'M50 0l14.700 14.600h20.700v20.700L100 50 85.400 64.700v20.700H64.700L50 100 35.300 85.400H14.600V64.700L0 50l14.600-14.700V14.600h20.700z'

/** Фонарь: один день учёбы. Не огонь, который «погас»: пропущенный день просто остаётся без света. */
export const Lantern = ({lit}: {lit: boolean}) => (
  <svg className="lantern" data-lit={lit || undefined} viewBox="0 0 40 52" aria-hidden="true">
    <circle className="glow" cx="20" cy="31" r="20" />
    <path className="metal" fillRule="evenodd" d="M20 0a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9zm0 2.600a1.900 1.900 0 1 0 0 3.800 1.900 1.900 0 0 0 0-3.800z" />
    <path className="metal" d="M20 7c6 2 10 6 11.500 11.500h-23C10 13 14 9 20 7z" />
    <path className="glass" d="M10 18.500h20L34 31l-5 13H11L6 31z" />
    <path className="flame" d="M20 22.500c3.500 4.500 5 7 5 10.500a5 5 0 0 1-10 0c0-3.500 1.500-6 5-10.500z" />
    <path className="frame" d="M10 18.500h20L34 31l-5 13H11L6 31zM15.500 18.500 12.500 31l3 13M24.500 18.500l3 12.500-3 13" />
    <path className="metal" d="M9.500 44h21l2.500 6H7z" />
  </svg>
)
const Star = () => <svg className="star" viewBox="0 0 100 100" aria-hidden="true"><path d={STAR8} /></svg>

/** Серия, опыт и уровень одной строкой. Нажатие ведёт в профиль. */
export function Stats({p, today}: {p: Progress; today: string | null}) {
  const days = today ? streak(p.days, today) : 0, {n} = levelOf(p.xp)
  return (
    <Link href="/profil/" className="stats playful-only" data-wait={useWait()}>
      <span><Lantern lit={days > 0 && p.days.includes(today!)} /><b>{t.progress.days(days)}<i className="sr"> {t.progress.inRow}, </i></b></span>
      <span><Star /><b>{p.xp}<i className="sr"> {t.progress.xpWord}, </i></b></span>
      <span className="lvl"><b>{t.progress.level(n)}</b></span>
    </Link>
  )
}
export function GoalBar({p, today, was}: {p: Progress; today: string | null; was?: Progress}) {
  const got = today ? xpToday(p, today) : 0, full = got >= p.goal
  return (
    <div className="aim" data-full={full || undefined}>
      <p><span>{full ? t.progress.goalDone : t.progress.goal}</span><b>{full ? <Star /> : t.progress.of(got, p.goal)}</b></p>
      <Meter label={t.progress.goalLabel(got, p.goal)} value={got} to={p.goal} was={was && today ? xpToday(was, today) : undefined} />
    </div>
  )
}
export function LevelBar({xp, was}: {xp: number; was?: number}) {
  const {n, from, to} = levelOf(xp)
  return (
    <div className="aim lvl-bar">
      <p><span>{t.progress.level(n)}</span><b>{t.progress.levelOf(xp, to)}</b></p>
      <Meter label={t.progress.levelLabel(n, xp, to)} value={xp} from={from} to={to} was={was === undefined ? undefined : Math.max(from, was)} />
    </div>
  )
}
/** Неделя фонарей. fresh: сегодняшний только что зажёгся. */
export function WeekRow({days, today, fresh = false}: {days: string[]; today: string | null; fresh?: boolean}) {
  if (!today) return <div className="week7" />
  const n = streak(days, today)
  return (
    <ul className="week7" aria-label={n ? t.home.streak(n) : t.progress.thisWeek}>
      {week(days, today).map((d, i) => (
        <li key={d.day} data-today={d.today || undefined} className={fresh && d.today && d.on ? 'light' : undefined}>
          <Lantern lit={d.on} /><span>{t.ramadan.week[i]}</span>{d.on && <span className="sr">, {t.progress.studied}</span>}
        </li>
      ))}
    </ul>
  )
}
