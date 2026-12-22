'use client'
import {t} from '@/i18n/ru'
import {level, useProgress, type Progress} from '@/progress/store'
import {streak} from '@/progress/streak'
import {useToday} from '@/progress/useToday'
import {SexSwitch} from './BySexText'
import {Choice} from './Choice'
import {LookSwitch} from './LookSwitch'
import {PrayerMarks} from './PrayerMarks'
import {Transfer} from './Transfer'

const NEXT = {curious: ['student', 7], student: ['knows', 30], knows: null} as const

function Level({p, today}: {p: Progress; today: string | null}) {
  const done = Object.keys(p.done).length, now = level(done), next = NEXT[now], days = today ? streak(p.days, today) : 0
  return (
    <section className="card" aria-labelledby="level">
      <h2 id="level">{t.levels[now]}</h2>
      <p className="chips"><span>{t.home.xp(p.xp)}</span>{days > 0 && <span>{t.home.streak(days)}</span>}</p>
      {next && <><progress value={done} max={next[1]} aria-hidden="true" /><p className="small soft">{t.profile.next(t.levels[next[0]], next[1] - done)}</p></>}
    </section>
  )
}
function SizeSwitch() {
  const [{scale}, update] = useProgress()
  return <Choice name="scale" legend={t.size.title} value={String(scale)} options={[['1', t.size.normal], ['1.15', t.size.large], ['1.3', t.size.huge]]} onChange={v => update(p => ({...p, scale: Number(v) as Progress['scale']}))} />
}
export function Profile() {
  const [p] = useProgress(), today = useToday()
  return <><Level p={p} today={today} /><PrayerMarks /><LookSwitch /><SizeSwitch /><SexSwitch /><Transfer /></>
}
