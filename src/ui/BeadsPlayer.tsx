'use client'
import {useState} from 'react'
import type {Marked} from '@/content/load'
import type {Dua} from '@/content/schema'
import {ROUND} from '@/dua/beads'
import {t} from '@/i18n/ru'
import {Beads} from './Beads'
import {DraftBadge} from './DraftBadge'
import {buzz, Words} from './DuaPlayer'
import {SkyBand} from './scene/Land'
import {Solo} from './Solo'
import {useWakeLock} from './useWakeLock'

/** Чётки без конца: круги по 33. Счёт живёт, пока открыт экран, и нигде не хранится. */
export function BeadsPlayer({rows}: {rows: Marked<Dua>[]}) {
  const [id, setId] = useState(rows[0]!.id), [n, setN] = useState(0), d = rows.find(x => x.id === id)!
  useWakeLock()
  const tell = () => { setN(n + 1); buzz((n + 1) % ROUND ? 12 : 60) }
  const round = Math.ceil(n / ROUND), bead = n - (round - 1) * ROUND
  return (
    <Solo stage="dua" closeHref="/dua/" closeLabel={t.dua.closeBeads}>
      <div className="row head"><h1 className="kicker">{t.dua.beads}</h1><DraftBadge approved={d.approved} review={d.review} /></div>
      <article className="card two step rosary">
        <div className="view" data-testid="beads" data-count="" onClick={tell}><SkyBand><Beads at={n} /><p className="round" data-on={n > 0}>{t.dua.roundN(Math.max(round, 1))}</p></SkyBand></div>
        <div className="say">
          <h2>{d.title}</h2>
          <Words arabic={d.arabic} translit={d.translit} />
          <p className={d.translation.includes('\n') ? 'lines many' : 'lines'}>{d.translation}</p>
        </div>
      </article>
      <p className="sr" role="status">{n > 0 && t.dua.round(round, bead)}</p>
      <div className="pager sticky">
        <button type="button" className="btn quiet" onClick={() => setN(0)} disabled={n === 0}>{t.dua.again}</button>
        <button type="button" className="btn tap" data-testid="main" onClick={tell}>{n ? bead : t.dua.begin}</button>
      </div>
      <fieldset className="choose">
        <legend>{t.dua.choose}</legend>
        {rows.map(x => <label key={x.id}><input type="radio" name="words" checked={x.id === id} onChange={() => { setId(x.id); setN(0) }} /><span>{x.title}</span></label>)}
      </fieldset>
    </Solo>
  )
}
