'use client'
import {t} from '@/i18n/ru'
import {stateOf} from '@/learn/plan'
import {useProgress} from '@/progress/store'
import {useToday} from '@/progress/useToday'
import Link from '../Go'
import {Shamsa} from '../Shamsa'

export type DoorSura = {n: number; name: string; ayahs: number}
const Go = () => <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>

/** Дверь в «Учить наизусть» на странице «Коран». */
export const LearnDoor = () => <Link href="/koran/naizust/" className="dua-strip folio-strip"><Shamsa of={7} n={7} /><span><b>{t.learn.title}</b><span>{t.learn.door}</span></span><Go /></Link>
/** На главной: только тому, кто уже выучил суру, и только в день, когда её пора вспомнить. */
export function LearnStrip({suras}: {suras: DoorSura[]}) {
  const [p] = useProgress(), today = useToday()
  const due = today ? suras.filter(s => stateOf(p.learn[s.n], s.ayahs, today).kind === 'due') : [], [s] = due
  if (!s) return null
  return <Link href={due.length > 1 ? '/koran/naizust/' : `/koran/naizust/${s.n}/`} className="dua-strip folio-strip"><Shamsa of={s.ayahs} n={s.ayahs} /><span><b>{t.learn.dueTitle}</b><span>{t.learn.dueNames(s.name, due.length - 1)}</span></span><Go /></Link>
}
