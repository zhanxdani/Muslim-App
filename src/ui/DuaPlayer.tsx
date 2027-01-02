'use client'
import {useLayoutEffect, useRef, useState, type MouseEvent} from 'react'
import type {Marked} from '@/content/load'
import type {Book, Dua, DuaGroup} from '@/content/schema'
import {SKY, STONE} from '@/dua/look'
import type {OnShelf} from '@/dua/shelves'
import {t} from '@/i18n/ru'
import {mushaf} from '@/quran/mushaf'
import {Beads, OneStone} from './Beads'
import {DraftBadge} from './DraftBadge'
import Link from 'next/link'
import {QuranCredit} from './QuranCredit'
import {Report} from './Report'
import {SkyBand} from './scene/Land'
import {slide} from './slide'
import {Solo} from './Solo'
import {Sources} from './Sources'
import {useWakeLock} from './useWakeLock'

/** После последнего повтора кнопка ненадолго замирает: рука ещё считает. */
const REST = 700
export const buzz = (ms: number) => { try { navigator.vibrate?.(ms) } catch { /* не везде можно */ } }

/** Под каждой арабской строкой стоит, как её читать. Если строк разное число, текст идёт целиком. */
export function Words({arabic, translit}: {arabic: string; translit: string}) {
  const a = arabic.split('\n'), b = translit.split('\n'), rows = a.length === b.length ? a.map((x, i) => [x, b[i]!] as const) : [[arabic, translit] as const]
  return rows.map(([ar, tr], i) => <div className="verse" key={i}><p className="arabic" lang="ar" dir="rtl">{mushaf(ar)}</p><p className="lines"><b>{tr}</b></p></div>)
}
/** Слова одной полки по одному. Где слова повторяют, считает нить чёток. */
export function DuaPlayer({group, rows, books, quran = false}: {group: DuaGroup; rows: OnShelf<Marked<Dua>>[]; books: Book[]; quran?: boolean}) {
  const [at, setAt] = useState(0), [n, setN] = useState(0)
  const top = useRef<HTMLHeadingElement>(null), rest = useRef(0)
  useWakeLock()
  const d = rows[at]!, of = d.repeat ?? 0, last = at === rows.length - 1, counting = n < of

  useLayoutEffect(() => {
    // ссылка на дуа: /dua/after/#dua-kursi
    const open = () => { const i = rows.findIndex(x => `#${x.id}` === location.hash); if (i >= 0) { setAt(i); setN(0) } }
    open()
    addEventListener('hashchange', open)
    return () => removeEventListener('hashchange', open)
  }, [rows])
  const go = (i: number) => {
    if (i < 0 || i >= rows.length) return
    setAt(i); setN(0)
    scrollTo({top: 0})
    top.current?.focus({preventScroll: true})
    slide(top.current?.closest('.step') ?? null, i - at)
  }
  const tell = () => {
    if (!counting) return
    setN(n + 1)
    if (n + 1 === of) rest.current = Date.now() + REST
    buzz(n + 1 === of ? 60 : 12)
  }
  const early = () => Date.now() < rest.current
  const press = () => { if (counting) tell(); else if (!early()) go(at + 1) }
  useLayoutEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.key === 'ArrowRight') go(at + 1)
      if (e.key === 'ArrowLeft') go(at - 1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const sky = <SkyBand sky={SKY[group]}>{of ? <Beads at={n} total={of} stone={STONE[group]} /> : <OneStone group={group} />}</SkyBand>
  return (
    <Solo stage="dua" closeHref="/dua/" closeLabel={t.dua.close} step={at + 1} total={rows.length} label={t.dua.step(at + 1, rows.length)}>
      <div className="row head"><h1 className="kicker">{t.dua.groups[group]}</h1><DraftBadge approved={d.approved} review={d.review} /><p className="small soft">{t.dua.step(at + 1, rows.length)}</p></div>
      <article className="card two step" data-testid="step">
        {/* по нити считать удобнее глазами, для клавиатуры и чтения вслух есть большая кнопка */}
        <div className="view" data-testid="beads" data-count={of ? '' : undefined} onClick={tell}>{sky}</div>
        <div className="say">
          <h2 ref={top} tabIndex={-1}>{d.title}</h2>
          <p className="when">{d.when}</p>
          <Words arabic={d.arabic} translit={d.translit} />
          {of > 0 && <p className="times">{t.dua.times(of)}</p>}
          <p className={d.translation.includes('\n') ? 'lines many' : 'lines'}>{d.translation}</p>
          {d.note && <div className="note"><p>{d.note}</p></div>}
          {counting && !last && <button type="button" className="uncount" onClick={() => go(at + 1)}>{t.dua.skip}</button>}
        </div>
      </article>
      <p className="sr" role="status">{n > 0 && t.dua.counted(n, of)}</p>
      <div className="pager sticky">
        <button type="button" className="btn quiet" onClick={() => go(at - 1)} disabled={at === 0}>{t.back}</button>
        {counting || !last
          ? <button type="button" className="btn tap" data-testid="main" onClick={press}>{!counting ? t.next : n ? t.dua.counted(n, of) : t.dua.count(of)}</button>
          : <Link href="/dua/" className="btn tap" data-testid="main" onClick={(e: MouseEvent) => { if (early()) e.preventDefault() }}>{t.dua.done}</Link>}
      </div>
      <Sources items={d.sources} books={books} from={quran ? `dua/${group}/${d.id}` : undefined} />
      {d.sources.some(s => s.kind === 'quran') && <QuranCredit />}
      <Report place={d.id} />
    </Solo>
  )
}
