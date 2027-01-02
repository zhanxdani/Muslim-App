'use client'
import type {SuraInfo} from '@/content/quran'
import type {Book, Learn, Review} from '@/content/schema'
import {t} from '@/i18n/ru'
import {useProgress, useWait} from '@/progress/store'
import {useToday} from '@/progress/useToday'
import {DraftBadge} from '../DraftBadge'
import Link from 'next/link'
import {Shamsa} from '../Shamsa'
import {Sources} from '../Sources'
import {WordsDoor} from './LearnDoor'
import {told} from './told'

export type LearnSura = Pick<SuraInfo, 'n' | 'name' | 'means' | 'arabic' | 'ayahs'> & {lesson: boolean}
const l = t.learn
function Row({s}: {s: LearnSura}) {
  const [p] = useProgress(), wait = useWait(), today = useToday(), k = p.learn[s.n], say = today && told(k, s.ayahs, today)
  return (
    <li>
      <Link href={`/koran/naizust/${s.n}/`} className="folio" data-due={say === l.due || undefined}>
        <Shamsa of={s.ayahs} n={Math.min(k?.n ?? 0, s.ayahs)} text={String(s.n)} />
        <span><span className="naming"><b>{s.name}</b><span className="arabic" lang="ar" dir="rtl" aria-hidden="true">{s.arabic}</span></span>{s.means && <span className="small">{s.means}</span>}<span className="small told">{l.ayahs(s.ayahs)}<span data-wait={wait}>{say && `. ${say}`}</span></span></span>
      </Link>
    </li>
  )
}
export function LearnList({suras, tips, books, quran, words, approved, review}: {suras: LearnSura[]; tips: Learn['tips']; books: Book[]; quran: boolean; words: boolean; approved: boolean; review: Review}) {
  return (
    <div className="wrap folios">
      {[{title: l.first, list: suras.filter(s => s.lesson)}, {title: l.more, list: suras.filter(s => !s.lesson)}].map(({title, list}) => list.length > 0 && (
        <section key={title}><h2>{title}</h2><ul>{list.map(s => <Row key={s.n} s={s} />)}</ul></section>
      ))}
      {words && <WordsDoor />}
      <section className="card tips">
        <h2>{l.tips}</h2>
        <DraftBadge approved={approved} review={review} />
        <ul>{tips.map(x => <li key={x.title}><h3>{x.title}</h3><p>{x.text}</p></li>)}</ul>
        <Sources items={tips.flatMap(x => x.sources)} books={books} from={quran ? 'koran/naizust' : undefined} />
      </section>
    </div>
  )
}
