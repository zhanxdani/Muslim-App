'use client'
import {t} from '@/i18n/ru'
import {stateOf} from '@/learn/plan'
import {useProgress} from '@/progress/store'
import {useToday} from '@/progress/useToday'
import Link from '../Go'
import {Shamsa} from '../Shamsa'

/** Сура или слова намаза, которые пора вспомнить. */
export type Due = {id: string; name: string; of: number; href: string}
export const Go = () => <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>

/** Дверь в «Учить наизусть» на странице «Коран». */
export const LearnDoor = () => <Link href="/koran/naizust/" className="dua-strip folio-strip"><Shamsa of={7} n={7} /><span><b>{t.learn.title}</b><span>{t.learn.door}</span></span><Go /></Link>
/** Дверь в «Слова намаза наизусть» на странице «Намаз по шагам». */
export const WordsDoor = () => <Link href="/namaz/naizust/" className="dua-strip folio-strip"><Shamsa of={5} n={5} /><span><b>{t.words.title}</b><span>{t.words.door}</span></span><Go /></Link>
/** На главной: только тому, кто уже что-то выучил, и только в день, когда пора вспомнить. Сначала суры, а когда их нет, слова намаза. */
export function LearnStrip({suras, words}: {suras: Due[]; words: Due[]}) {
  const [p] = useProgress(), today = useToday()
  const due = (list: Due[]) => (today ? list.filter(s => stateOf(p.learn[s.id], s.of, today).kind === 'due') : [])
  const ayahs = due(suras), list = ayahs.length ? ayahs : due(words), [s] = list
  if (!s) return null
  return <Link href={list.length > 1 ? s.href.replace(/[^/]+\/$/, '') : s.href} className="dua-strip folio-strip"><Shamsa of={s.of} n={s.of} /><span><b>{ayahs.length ? t.learn.dueTitle : t.words.dueTitle}</b><span>{t.learn.dueNames(s.name, list.length - 1)}</span></span><Go /></Link>
}
