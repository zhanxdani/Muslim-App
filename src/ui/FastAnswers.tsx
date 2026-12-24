'use client'
import {useDeferredValue, useId, useLayoutEffect, useState} from 'react'
import type {Marked} from '@/content/load'
import type {Answer, Book} from '@/content/schema'
import {t} from '@/i18n/ru'
import {findArticles} from '@/wiki/search'
import {DraftBadge} from './DraftBadge'
import {Report} from './Report'
import {Sources} from './Sources'

const r = t.ramadan, GROUPS = Object.keys(r.groups) as Answer['group'][]
const ICONS: Record<Answer['verdict'], string> = {ok: 'M5 12.500l4.500 4.500L19 7.500', breaks: 'M6.500 6.500l11 11M17.500 6.500l-11 11', stop: 'M9 6v12M15 6v12', later: 'M12 6.500V12l4 2.500', ask: 'M8.500 9a3.500 3.500 0 1 1 5.200 3.100c-1.200.7-1.700 1.300-1.700 2.400M12 18.200v.1'}
export type AnswerRow = Marked<Answer>

function Item({a, books, from}: {a: AnswerRow; books: Book[]; from?: string}) {
  return (
    <details>
      <summary><b>{a.q}</b><span className="verdict" data-verdict={a.verdict}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[a.verdict]} /></svg>{r.verdicts[a.verdict]}</span></summary>
      <div className="said">
        <p className="short">{a.short}</p>
        <p>{a.body}</p>
        <DraftBadge approved={a.approved} review={a.review} />
        <Sources items={a.sources} books={books} from={from} />
        <Report place={a.id} />
      </div>
    </details>
  )
}
/** Короткие ответы: итог виден сразу, объяснение и источники внутри. Пока человек ищет, разделов нет, сверху самое близкое. */
export function FastAnswers({rows, books, from}: {rows: AnswerRow[]; books: Book[]; from?: string}) {
  const [q, setQ] = useState(''), id = useId(), asked = useDeferredValue(q).trim()
  const found = asked ? findArticles(asked, rows.map(a => ({id: a.id, title: a.q, also: a.also, lead: `${a.short} ${a.body}`, a}))).map(x => x.a) : []
  useLayoutEffect(() => { const was = new URLSearchParams(location.search).get('q'); if (was) setQ(was) }, [])
  const ask = (text: string) => { setQ(text); history.replaceState(history.state, '', text.trim() ? `?q=${encodeURIComponent(text)}` : location.pathname) }
  const list = (all: AnswerRow[]) => all.map(a => <Item key={a.id} a={a} books={books} from={from} />)
  return (
    <section className="can" aria-labelledby="can">
      <h2 id="can">{r.answers}</h2>
      <div className="find">
        <label htmlFor={id}>{r.find}</label>
        <input id={id} type="search" autoComplete="off" enterKeyHint="search" placeholder={r.example} value={q} onChange={e => ask(e.target.value)} />
        <p className="small soft" role="status">{!asked ? '' : found.length ? r.found(found.length) : r.none}</p>
      </div>
      {asked ? <div className="cans">{list(found)}</div> : GROUPS.map(g => {
        const own = rows.filter(a => a.group === g)
        return own.length > 0 && <div className="cans" key={g}><h3>{r.groups[g]}</h3>{list(own)}</div>
      })}
    </section>
  )
}
