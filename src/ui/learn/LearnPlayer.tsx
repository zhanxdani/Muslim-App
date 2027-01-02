'use client'
import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import type {SuraInfo} from '@/content/quran'
import type {Review} from '@/content/schema'
import {t} from '@/i18n/ru'
import {learnAyah, recall, stateOf} from '@/learn/plan'
import {begin, learn, next, READS, redo, veiled, type Run} from '@/learn/run'
import {useProgress, useWait} from '@/progress/store'
import {localDay} from '@/progress/streak'
import {mushaf} from '@/quran/mushaf'
import {DraftBadge} from '../DraftBadge'
import {buzz} from '../DuaPlayer'
import Link from '../Go'
import {QuranCredit} from '../QuranCredit'
import {Report} from '../Report'
import {Shamsa} from '../Shamsa'
import {slide} from '../slide'
import {Solo} from '../Solo'
import {useWakeLock} from '../useWakeLock'
import {Verse, type Words} from './Verse'

export type Verses = (Words & {sense: string; notes: string})[]
const HOME = '/koran/naizust/'

/** Сура наизусть: по одному аяту, слова закрываются понемногу. Выученную суру повторяют целиком. */
export function LearnPlayer({sura, ayahs, basmala, approved, review}: {sura: SuraInfo; ayahs: Verses; basmala: {arabic: string; reading: string} | null; approved: boolean; review: Review}) {
  const [p, update] = useProgress(), wait = useWait(), known = p.learn[sura.n], of = ayahs.length
  const [moved, setRun] = useState<Run | null>(null), run = moved ?? begin(known, of, localDay())
  /** read: сколько раз прочитали, open: открытые слова, shown: сколько аятов открыто подряд, marked: где сбились. */
  const [read, setRead] = useState(0), [open, setOpen] = useState<number[]>([]), [shown, setShown] = useState(0), [marked, setMarked] = useState<number[]>([])
  const top = useRef<HTMLHeadingElement>(null), last = useRef<HTMLLIElement>(null)
  useWakeLock()
  const task = run.tasks[run.i]!, done = Math.min(known?.n ?? 0, of), a = task.a, now = ayahs[a - 1]!, chain = task.kind === 'join' || task.kind === 'review'
  const veil = veiled(task, now.words.length), bare = veil.every(i => open.includes(i)), ready = chain ? shown === a : task.kind === 'heart' ? bare : true

  const show = (r: Run, way: number) => {
    setRun(r); setRead(0); setOpen([]); setShown(0); setMarked([])
    scrollTo({top: 0})
    requestAnimationFrame(() => { top.current?.focus({preventScroll: true}); slide(top.current?.closest('.say') ?? null, way) })
  }
  const forward = () => {
    const r = next(run, marked), today = localDay()
    if (r.over) update(p => (r.mode === 'learn' ? learnAyah(p, sura.n, r.a, today) : recall(p, sura.n, !r.slips.length, today)))
    if (r.over) buzz(40)
    show(r, 1)
  }
  const press = () => {
    if (task.kind === 'read' && read + 1 < READS) { setRead(read + 1); buzz(12) }
    else if (task.kind === 'heart' && !bare) setOpen(veil)
    else if (chain && shown < a) setShown(shown + 1)
    else forward()
  }
  const unsure = (task.kind === 'heart' || task.kind === 'join') && ready, back = () => { if (unsure) show(redo(run), -1); else if (run.i) show({...run, i: run.i - 1}, -1) }
  // на компьютере шаги листают и стрелками
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (run.over || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.key === 'ArrowRight') press()
      if (e.key === 'ArrowLeft') back()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const tap = (i: number) => setOpen(open.includes(i) ? open.filter(x => x !== i) : [...open, i])
  // открытый аят не прячется под кнопками
  useLayoutEffect(() => { if (shown) last.current?.scrollIntoView({block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}) }, [shown])

  const l = t.learn, finished = run.over && done >= of, state = stateOf(known, of, localDay())
  // полоса растёт с каждым шагом, а не только с каждым аятом
  const along = run.over ? done : run.mode === 'learn' ? done + run.i / run.tasks.length : run.i ? of : shown
  const title = run.over ? (run.mode === 'review' ? (run.slips.length ? l.worked : l.recalled) : finished ? l.learned : l.ayahDone(run.a))
    : task.kind === 'read' ? l.read(a) : task.kind === 'gaps' ? l.gaps(a) : task.kind === 'heart' || (task.kind === 'join' && a === 1) ? l.heart(a) : task.kind === 'join' ? l.join(a) : l.review
  const hint = run.over ? (finished ? l.again(state.kind === 'rest' ? state.days : 1) : l.left(of - done))
    : task.kind === 'read' ? l.readHint : task.kind === 'gaps' ? (task.odd ? l.otherHint : l.gapsHint) : task.kind === 'heart' || (task.kind === 'join' && a === 1) ? l.heartHint : task.kind === 'join' ? l.joinHint : l.reviewHint
  const main = task.kind === 'read' ? l.readDone : chain && shown < a ? l.openAyah(shown + 1) : task.kind === 'heart' && !bare ? l.open : task.kind === 'heart' || task.kind === 'join' ? l.right : t.next
  return (
    <Solo stage="quran" closeHref={HOME} closeLabel={l.close} step={along} total={of} label={l.part(done, of)}>
      <div className="row head"><h1 className="kicker">{sura.name}</h1><DraftBadge approved={approved} review={review} /></div>
      <article className="card two learn" data-size={p.ayahSize} data-wait={wait} data-testid="learn" data-kind={run.over ? 'over' : task.kind}>
        <div className="view folio">
          <div className="emblem"><Shamsa of={of} n={done} now={run.over ? undefined : run.mode === 'learn' ? run.a : undefined} text={done < of ? `${done}/${of}` : undefined} />
          <div><p className="arabic title" lang="ar" dir="rtl">{sura.arabic}</p>{sura.means && <p>{sura.means}</p>}</div></div>
        </div>
        <div className="say">
          <h2 ref={top} tabIndex={-1}>{title}</h2>
          <p className="when">{hint}</p>
          {run.over ? finished && <p>{l.ask}</p> : <>
            {basmala && (chain || (task.kind === 'read' && a === 1)) && <div className="basmala-line"><p className="arabic" lang="ar" dir="rtl">{mushaf(basmala.arabic)}</p><p className="lines">{basmala.reading}</p></div>}
            {chain ? (
              <ol className="chain">
                {ayahs.slice(0, a).map((v, i) => (
                  <li key={`${run.turn}:${i}`} ref={i === shown - 1 ? last : undefined} data-open={i < shown || undefined} data-next={i === shown || undefined}>
                    {i < shown ? <><Verse n={i + 1} v={v} />{task.kind === 'review' && <button type="button" className="slip" aria-pressed={marked.includes(i + 1)} aria-label={l.markAyah(i + 1)} onClick={() => setMarked(marked.includes(i + 1) ? marked.filter(x => x !== i + 1) : [...marked, i + 1])}>{l.mark}</button>}</> : <span className="closed">{t.quran.ayah(i + 1)}</span>}
                  </li>
                ))}
              </ol>
            ) : <>
              <Verse n={a} v={now} veil={veil} open={open} tap={tap} key={`${run.turn}:${run.i}`} />
              {task.kind === 'read' && <p className="reads" aria-hidden="true">{Array.from({length: READS}, (_, i) => <i key={i} data-on={i < read || undefined} />)}</p>}
              <div className="gist"><p className="lines">{now.sense}</p>{now.notes && <details><summary>{t.quran.notes}</summary><p className="lines small">{now.notes}</p></details>}</div>
            </>}
          </>}
        </div>
      </article>
      <p className="sr" role="status">{task.kind === 'read' && read > 0 && l.reads(read, READS)}</p>
      <div className={`pager sticky${run.over ? ' snug' : ''}`}>
        {run.over ? (finished
          ? <><Link href={`/koran/sura/?s=${sura.n}`} className="btn quiet" scroll={false}>{l.inQuran}</Link><Link href={HOME} className="btn" data-testid="main">{l.list}</Link></>
          : <><Link href={HOME} className="btn quiet">{l.enough}</Link><button type="button" className="btn" data-testid="main" onClick={() => show(learn(run.a + 1), 1)}>{l.nextAyah}</button></>) : <>
          {(unsure || run.i > 0) && <button type="button" className="btn quiet" onClick={back}>{unsure ? l.once : t.back}</button>}
          <button type="button" className="btn tap" data-testid="main" onClick={press}>{main}</button>
        </>}
      </div>
      {!run.over && <QuranCredit />}
      <Report place={`naizust, ${sura.n}:${a}`} />
    </Solo>
  )
}
