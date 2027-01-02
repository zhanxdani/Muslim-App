'use client'
import {useEffect, useRef, useState} from 'react'
import type {PoseId} from '@/content/poses'
import type {Book, BySex, PrayerStep, Review} from '@/content/schema'
import {t} from '@/i18n/ru'
import {useProgress} from '@/progress/store'
import {BySexText, SexSwitch} from '../BySexText'
import {DraftBadge} from '../DraftBadge'
import Link from 'next/link'
import type {Art} from '../Pose'
import {Report} from '../Report'
import {PRAYER_SKY} from '../scene/sky'
import {slide} from '../slide'
import {Sources} from '../Sources'
import {Figure, FigureTools, LOOK, poseBefore, raises} from './Figure'
import {stay} from './figure/stay'

const f = t.figure
export type Move = {id: string; pose: PoseId; rakat: number; name: string; note: string; bySex?: BySex; sources: PrayerStep['sources']}

/** «Движения намаза»: фигура проходит весь утренний намаз. Любое положение можно открыть отдельно. */
export function Moves({moves, rakats, title, approved, review, books, art, quran}: {moves: Move[]; rakats: number; title: string; approved: boolean; review: Review; books: Book[]; art: Art; quran: boolean}) {
  const [{sex}] = useProgress(), [at, setAt] = useState(0), [look, setLook] = useState(LOOK), [play, setPlay] = useState(false), top = useRef<HTMLElement>(null), say = useRef<HTMLDivElement>(null)
  const move = moves[at]!, poses = moves.map(m => m.pose), last = at === moves.length - 1
  const go = (n: number) => { if (n < 0 || n >= moves.length || n === at) return; setAt(n); slide(say.current, n - at) }
  const pick = (n: number) => {
    setPlay(false); go(n)
    // фигура могла остаться выше экрана
    top.current?.scrollIntoView({block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'})
  }
  useEffect(() => {
    if (!play) return
    const wait = setTimeout(() => { if (last) setPlay(false); else go(at + 1) }, stay(poseBefore(poses, at), move.pose, raises(move.id)) * 1000)
    return () => clearTimeout(wait)
  }, [play, at, look.again])
  const start = () => {
    // с начала: если всё показано, идём к такбиру, а если уже стоим в положении, показываем, как в него пришли
    if (!play) { if (last) setAt(0); else setLook({...look, again: look.again + 1}) }
    setPlay(!play)
  }
  return (
    <div className="wrap moves">
      <section className="moves-view" ref={top} aria-label={title}>
        <div className="view" data-sky={PRAYER_SKY.fajr}><Figure id={move.pose} sex={sex} art={art} title={move.name} from={poseBefore(poses, at)} finger={raises(move.id)} look={look} /><FigureTools look={look} onLook={setLook} /></div>
        <div className="moves-play">
          <button type="button" className="step-by" aria-label={f.prev} disabled={at === 0} onClick={() => pick(at - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
          <button type="button" className="btn" onClick={start}>{play ? f.stop : f.play}</button>
          <button type="button" className="step-by" aria-label={f.next} disabled={last} onClick={() => pick(at + 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
        </div>
      </section>
      <div className="moves-side">
        <div className="card moves-say" ref={say}>
          <div className="row head"><p className="small soft">{t.prayer.rakat(move.rakat, rakats)}</p><DraftBadge approved={approved} review={review} /></div>
          <div role="status"><h2>{move.name}</h2></div>
          <p>{move.note}</p>
          {move.bySex && <BySexText text={move.bySex} />}
          <p className="small"><Link href={`/namaz/fajr/#${move.id}`} prefetch={false}>{f.words}</Link></p>
        </div>
        <SexSwitch />
        <nav aria-label={f.list}>
          {Array.from({length: rakats}, (_, r) => (
            <section key={r}>
              <h3>{t.prayer.rakat(r + 1, rakats)}</h3>
              <ol>{moves.map((m, i) => m.rakat === r + 1 && (
                <li key={m.id}><button type="button" aria-pressed={i === at} onClick={() => pick(i)}><Mini art={art[`pose-${m.pose}-${sex ?? 'male'}`]!} /><span>{m.name}</span></button></li>
              ))}</ol>
            </section>
          ))}
        </nav>
        <Sources items={move.sources} books={books} from={quran ? `namaz/fajr/${move.id}` : undefined} />
        <Report place={`pozy, ${move.id}`} />
      </div>
    </div>
  )
}
/** Маленький рисунок позы в списке. Это украшение: положение названо рядом. */
const Mini = ({art}: {art: string}) => <span className="mini" aria-hidden="true" dangerouslySetInnerHTML={{__html: art}} />
/** Дверь на страницу «Движения намаза». */
export function MovesDoor({art}: {art: string}) {
  return (
    <Link href="/namaz/pozy/" className="dua-strip moves-strip">
      <Mini art={art} />
      <span><b>{f.strip}</b><span>{f.stripText}</span></span>
      <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </Link>
  )
}
