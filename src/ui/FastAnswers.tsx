'use client'
import {useDeferredValue, useId} from 'react'
import type {Marked} from '@/content/load'
import type {Book, FastAnswer} from '@/content/schema'
import {t} from '@/i18n/ru'
import {findArticles} from '@/wiki/search'
import {AnswerItem} from './AnswerItem'
import {useAsked} from './useAsked'

const r = t.ramadan, GROUPS = Object.keys(r.groups) as FastAnswer['group'][]
export type FastRow = Marked<FastAnswer>

/** Короткие ответы: итог виден сразу, объяснение и источники внутри. Пока человек ищет, разделов нет, сверху самое близкое. */
export function FastAnswers({rows, books, from}: {rows: FastRow[]; books: Book[]; from?: string}) {
  const {q, ask, box} = useAsked(), id = useId(), asked = useDeferredValue(q).trim()
  const found = asked ? findArticles(asked, rows.map(a => ({id: a.id, title: a.q, also: a.also, lead: `${a.short} ${a.body}`, a}))).map(x => x.a) : []
  const list = (all: FastRow[]) => all.map(a => <AnswerItem key={a.id} a={a} books={books} from={from} />)
  return (
    <section className="can" aria-labelledby="can">
      <h2 id="can">{r.answers}</h2>
      <div className="find">
        <label htmlFor={id}>{r.find}</label>
        <input id={id} type="search" autoComplete="off" enterKeyHint="search" placeholder={r.example} value={q} onChange={e => ask(e.target.value)} ref={box} />
        <p className="small soft" role="status">{!asked ? '' : found.length ? r.found(found.length) : r.none}</p>
      </div>
      {asked ? <div className="cans">{list(found)}</div> : GROUPS.map(g => {
        const own = rows.filter(a => a.group === g)
        return own.length > 0 && <div className="cans" key={g}><h3>{r.groups[g]}</h3>{list(own)}</div>
      })}
    </section>
  )
}
