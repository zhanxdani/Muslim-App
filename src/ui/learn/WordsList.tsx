'use client'
import type {PoseId, Review} from '@/content/schema'
import {t} from '@/i18n/ru'
import {useProgress, useWait} from '@/progress/store'
import {useToday} from '@/progress/useToday'
import {mushaf} from '@/quran/mushaf'
import {Rosary} from '../Beads'
import {DraftBadge} from '../DraftBadge'
import Link from 'next/link'
import type {Art} from '../Pose'
import {Shamsa} from '../Shamsa'
import {Go, LearnDoor} from './LearnDoor'
import {told} from './told'

export type Line = {id: string; title: string; of: number; href: string; arabic: string}
export type Stance = {group: 'prayer' | 'witr' | 'after'; pose: PoseId | null; lines: Line[]}
const GROUPS = ['prayer', 'witr', 'after'] as const

function Row({line: {id, title, of, href, arabic}}: {line: Line}) {
  const [p] = useProgress(), wait = useWait(), today = useToday(), k = p.learn[id], say = today && told(k, of, today)
  return (
    <li>
      <Link href={href} className="utter" data-due={say === t.learn.due || undefined}>
        <Shamsa of={of} n={Math.min(k?.n ?? 0, of)} />
        <span><b>{title}</b><span className="small told">{/^\d/.test(id) ? t.learn.ayahs(of) : t.words.lines(of)}<span data-wait={wait}>{say && `. ${say}`}</span></span></span>
        {/* на широком экране, когда в положении говорят одно, рядом видно и сами слова */}
        <span className="arabic" lang="ar" dir="rtl" aria-hidden="true">{mushaf(arabic)}</span>
        <Go />
      </Link>
    </li>
  )
}
export function WordsList({stances, art, suras, approved, review}: {stances: Stance[]; art: Art; suras: boolean; approved: boolean; review: Review}) {
  const [{sex}] = useProgress()
  return (
    <div className="wrap stances">
      {GROUPS.map(group => {
        const list = stances.filter(s => s.group === group)
        return list.length > 0 && (
          <section key={group}>
            <div className="row head"><h2>{t.words.groups[group]}</h2>{group === 'prayer' && <DraftBadge approved={approved} review={review} />}</div>
            <ol>{list.map((s, i) => (
              <li key={s.lines[0]!.id} className="card stance">
                {/* фигура здесь только украшение: положение названо в строке. Пока человек не выбрал, фигуры чередуются */}
                <div className="view spot" data-sky={group === 'prayer' ? 'day' : 'isha'} aria-hidden="true">{s.pose ? <div className="poses"><div className="art" dangerouslySetInnerHTML={{__html: art[`pose-${s.pose}-${sex ?? (i % 2 ? 'female' : 'male')}`]!}} /></div> : <Rosary />}</div>
                <ul>{s.lines.map(line => <Row key={line.id} line={line} />)}</ul>
              </li>
            ))}</ol>
          </section>
        )
      })}
      {suras && <LearnDoor />}
    </div>
  )
}
