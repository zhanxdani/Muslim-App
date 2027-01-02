'use client'
import Link from 'next/link'
import {useId} from 'react'
import {t} from '@/i18n/ru'
import {AWARDS, awardsOf} from '@/progress/awards'
import {level, owed, useProgress, useWait, type Progress} from '@/progress/store'
import {streak} from '@/progress/streak'
import {useToday} from '@/progress/useToday'
import {SexSwitch} from './BySexText'
import {AccountCard} from './AccountCard'
import {InstallCard} from './install/InstallStrip'
import {Choice} from './Choice'
import {LookSwitch} from './LookSwitch'
import {Medals} from './Medal'
import {PrayerMarks} from './PrayerMarks'
import {Fade, mix} from './scene/Fade'
import {SkyBand} from './scene/Land'
import {peak} from './scene/shape'
import {LevelBar, WeekRow} from './Tally'
import {Transfer} from './Transfer'
import {UpdateCard} from './UpdateCard'
import {LangSwitch} from './LangSwitch'

const NEXT = {curious: ['student', 7], student: ['knows', 30], knows: null} as const

/** Подъём на вершину: сколько пройдено до следующего уровня. То же самое написано словами рядом. */
function Climb({part}: {part: number}) {
  const at = Math.max(0.04, Math.min(1, part)), k = useId()
  return (
    <svg className="climb" viewBox="0 0 200 130" aria-hidden="true">
      <defs><Fade id={`${k}m`} tones={[[0, mix('m2', 'snow', 22)], [.7, 'var(--m2)'], [1, mix('m2', 'm1', 60)]]} />{PEAKS.map((p, i) => <clipPath key={i} id={`${k}${i}`}><path d={p.body} /></clipPath>)}<Fade id={`${k}v`} tones={[[.62, '#fff'], [1, '#fff', 0]]} /><mask id={`${k}w`}><path fill={`url(#${k}v)`} d="M-10 0h220v130H-10z" /></mask></defs>
      <g mask={`url(#${k}w)`}>{PEAKS.map((p, i) => <g key={i} clipPath={`url(#${k}${i})`}><path fill={`url(#${k}m)`} d={p.body} /><path fill="var(--snow)" d={p.snow} /><path fill="var(--m2-d)" opacity=".34" d={p.shade} /></g>)}</g>
      {[1, at].map((k, i) => <path key={i} className={i ? 'gone' : ''} pathLength="1" strokeDasharray={`${k} 1`} d={CLIMB} />)}
      <circle r="7" style={{offsetPath: `path('${CLIMB}')`, offsetDistance: `${at * 100}%`}} />
    </svg>
  )
}
const PEAKS = [peak({x: 56, top: 56, left: 62, right: 76, base: 130, snow: .74, seed: 4}), peak({x: 132, top: 12, left: 96, right: 72, base: 130, snow: .7, seed: 3})]
const CLIMB = 'M12 126C50 122 90 124 96 112S58 98 74 88s52 6 54-8-22-14-14-26 14-20 18-34'
function Level({p}: {p: Progress}) {
  const done = Object.keys(p.done).length, now = level(done), next = NEXT[now]
  return (
    <section className="level" data-wait={useWait()} aria-labelledby="level">
      <Climb part={next ? done / next[1] : 1} />
      <div>
      <h2 id="level">{t.levels[now]}</h2>
      {next && <p className="small">{t.profile.next(t.levels[next[0]], next[1] - done)}</p>}
      </div>
    </section>
  )
}
/** Серия, уровень и цель на день. */
function Study({p, today}: {p: Progress; today: string | null}) {
  const [, update] = useProgress(), days = today ? streak(p.days, today) : 0
  return (
    <section className="card study" data-wait={useWait()} aria-labelledby="study">
      <h2 id="study">{days ? t.home.streak(days) : t.progress.thisWeek}</h2>
      <WeekRow days={p.days} today={today} />
      <p className="small soft">{days ? t.progress.streakText : t.progress.noStreak}</p>
      <LevelBar xp={p.xp} />
      <Choice name="goal" legend={t.progress.goalTitle} value={String(p.goal)} options={[10, 20, 30].map(n => [String(n), t.progress.goalXp(n)])} onChange={v => update(p => ({...p, goal: Number(v) as Progress['goal']}))} />
      <p className="small soft">{t.progress.goalText}</p>
    </section>
  )
}
function Awards({p}: {p: Progress}) {
  const has = awardsOf(p)
  return (
    <section className="card awards" data-wait={useWait()} aria-labelledby="awards">
      <div className="row"><h2 id="awards">{t.awards.title}</h2><p className="soft">{t.awards.count(has.length, AWARDS.length)}</p></div>
      <Medals ids={AWARDS} has={has} />
      <p className="small soft">{t.awards.text}</p>
    </section>
  )
}
function SizeSwitch() {
  const [{scale}, update] = useProgress()
  return <Choice name="scale" legend={t.size.title} value={String(scale)} options={[['1', t.size.normal], ['1.15', t.size.large], ['1.3', t.size.huge]]} onChange={v => update(p => ({...p, scale: Number(v) as Progress['scale']}))} />
}
export function Profile() {
  const [p] = useProgress(), today = useToday(), wait = useWait()
  return (
    <>
      <SkyBand shared className="top self"><div className="wrap"><h1>{t.profile.title}</h1><Level p={p} /></div></SkyBand>
      <div className="wrap columns"><div><AccountCard />{owed(p) > 0 && <Link href="/ramadan/" className="card owed-link">{t.ramadan.owedLink(owed(p))}</Link>}<Study p={p} today={today} /><Awards p={p} /></div><div><PrayerMarks /><InstallCard /><div className="card looks" data-wait={wait}><LookSwitch /><SizeSwitch /><SexSwitch /><LangSwitch /></div><Transfer /><UpdateCard /></div></div>
    </>
  )
}
