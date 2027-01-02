'use client'
import {t} from '@/i18n/ru'
import type {Due} from '@/today/plan'
import Link from 'next/link'
import {Shamsa} from '../Shamsa'

export const Go = () => <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>

/** Дверь в «Учить наизусть» на странице «Коран». */
export const LearnDoor = () => <Link href="/koran/naizust/" className="dua-strip folio-strip"><Shamsa of={7} n={7} /><span><b>{t.learn.title}</b><span>{t.learn.door}</span></span><Go /></Link>
/** Дверь в «Слова намаза наизусть» на странице «Намаз по шагам». */
export const WordsDoor = () => <Link href="/namaz/naizust/" className="dua-strip folio-strip"><Shamsa of={5} n={5} /><span><b>{t.words.title}</b><span>{t.words.door}</span></span><Go /></Link>
/** На «Сегодня»: только в тот день, когда выученное пора вспомнить. */
export function DueStrip({kind, list}: {kind: 'sura' | 'words'; list: Due[]}) {
  const [s] = list
  if (!s) return null
  return <Link href={list.length > 1 ? s.href.replace(/[^/]+\/$/, '') : s.href} className="dua-strip folio-strip"><Shamsa of={s.of} n={s.of} /><span><b>{kind === 'sura' ? t.learn.dueTitle : t.words.dueTitle}</b><span>{t.learn.dueNames(s.name, list.length - 1)}</span></span><Go /></Link>
}
