'use client'
import {t} from '@/i18n/ru'
import {level, useProgress, type Progress} from '@/progress/store'
import {streak} from '@/progress/streak'
import {useToday} from '@/progress/useToday'
import {SexSwitch} from './BySexText'
import {Choice} from './Choice'
import {LookSwitch} from './LookSwitch'
import {PrayerMarks} from './PrayerMarks'
import {SkyBand} from './scene/Land'
import {Transfer} from './Transfer'

const NEXT = {curious: ['student', 7], student: ['knows', 30], knows: null} as const

/** Подъём на вершину: сколько пройдено до следующего уровня. То же самое написано словами рядом. */
function Climb({part}: {part: number}) {
  const at = Math.max(0.04, Math.min(1, part))
  return (
    <svg className="climb" viewBox="0 0 200 130" aria-hidden="true">
      <path fill="var(--m2)" d="M0 130 62 62l26 24 44-70 68 114z" /><path fill="var(--snow)" d="m132 16 26 43-14-5-9 14-13-15-14 9z" />
      {[1, at].map((k, i) => <path key={i} className={i ? 'gone' : ''} pathLength="1" strokeDasharray={`${k} 1`} d={CLIMB} />)}
      <circle r="7" style={{offsetPath: `path('${CLIMB}')`, offsetDistance: `${at * 100}%`}} />
    </svg>
  )
}
const CLIMB = 'M12 126C50 122 90 124 96 112S58 98 74 88s52 6 54-8-22-14-14-26 14-20 18-34'
function Level({p, today}: {p: Progress; today: string | null}) {
  const done = Object.keys(p.done).length, now = level(done), next = NEXT[now], days = today ? streak(p.days, today) : 0
  return (
    <section className="level" aria-labelledby="level">
      <Climb part={next ? done / next[1] : 1} />
      <div>
      <h2 id="level">{t.levels[now]}</h2>
      <p className="chips"><span>{t.home.xp(p.xp)}</span>{days > 0 && <span>{t.home.streak(days)}</span>}</p>
      {next && <p className="small">{t.profile.next(t.levels[next[0]], next[1] - done)}</p>}
      </div>
    </section>
  )
}
function SizeSwitch() {
  const [{scale}, update] = useProgress()
  return <Choice name="scale" legend={t.size.title} value={String(scale)} options={[['1', t.size.normal], ['1.15', t.size.large], ['1.3', t.size.huge]]} onChange={v => update(p => ({...p, scale: Number(v) as Progress['scale']}))} />
}
export function Profile() {
  const [p] = useProgress(), today = useToday()
  return (
    <>
      <SkyBand className="top self"><div className="wrap"><h1>{t.profile.title}</h1><Level p={p} today={today} /></div></SkyBand>
      <div className="wrap columns"><div><PrayerMarks /><Transfer /></div><div className="card"><LookSwitch /><SizeSwitch /><SexSwitch /></div></div>
    </>
  )
}
