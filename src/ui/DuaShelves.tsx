'use client'
import {useDeferredValue, useId, useLayoutEffect, useState, type CSSProperties} from 'react'
import type {DuaGroup} from '@/content/schema'
import {ROUND} from '@/dua/beads'
import {HOURS, SKY} from '@/dua/look'
import {useMoment} from '@/dua/useMoment'
import {t} from '@/i18n/ru'
import {findArticles} from '@/wiki/search'
import {Beads, Stone} from './Beads'
import Link from './Go'
import {SkyBand} from './scene/Land'

export type DuaRow = {id: string; title: string; also: string[]; lead: string; group: DuaGroup}
export type DuaShelf = {group: DuaGroup; titles: string[]}
const url = (group: DuaGroup) => `/dua/${group}/`

/** Нить через всё небо: её можно перебирать прямо здесь, а кнопка ведёт к чёткам. */
export function BeadsDoor() {
  const [n, setN] = useState(ROUND + 7)
  return <button type="button" className="string" aria-label={t.dua.move} onClick={() => setN(n + 1)}><Beads at={n} reach={22} /></button>
}
/** Нить под камнями на широком экране: та же дуга, по которой они висят. */
function Cord({of}: {of: number}) {
  const half = 50 - 50 / of, end = 1.12, y = 100 * (1 - end * end)
  return <svg className="cord" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={`M${50 - half * end} ${y}Q50 ${100 * (1 + end * end)} ${50 + half * end} ${y}`} /></svg>
}
/** Полки: часы дня в окнах, случаи камнями на нитке. Пока человек ищет, вместо полок стоят ответы. */
export function DuaShelves({shelves, rows}: {shelves: DuaShelf[]; rows: DuaRow[]}) {
  const [q, setQ] = useState(''), id = useId(), asked = useDeferredValue(q).trim(), moment = useMoment()
  const found = asked ? findArticles(asked, rows) : []
  useLayoutEffect(() => { const was = new URLSearchParams(location.search).get('q'); if (was) setQ(was) }, [])
  const ask = (text: string) => { setQ(text); history.replaceState(history.state, '', text.trim() ? `?q=${encodeURIComponent(text)}` : location.pathname) }
  const hours = HOURS.filter(g => shelves.some(s => s.group === g)), cases = shelves.filter(s => !(HOURS as readonly string[]).includes(s.group))
  return (
    <div className="wrap wiki duas-all">
      <div className="card find">
        <label htmlFor={id}>{t.dua.find}</label>
        <input id={id} type="search" autoComplete="off" enterKeyHint="search" placeholder={t.dua.example} value={q} onChange={e => ask(e.target.value)} />
        <p className="small soft" role="status">{!asked ? '' : found.length ? t.dua.found(found.length) : t.dua.none}</p>
      </div>
      {asked ? <ul className="answers">{found.map(d => <li key={d.id}><Link href={`${url(d.group)}#${d.id}`} prefetch={false}><b>{d.title}</b><span>{d.lead}</span></Link></li>)}</ul> : <>
        {hours.length > 0 && <section aria-labelledby="hours">
          <h2 id="hours">{t.dua.hours}</h2>
          <ul className="windows">
            {hours.map(g => (
              <li key={g}><Link href={url(g)} data-now={moment === g || undefined}>
                <span className="window" aria-hidden="true"><SkyBand sky={SKY[g]} /></span><b>{t.dua.groups[g]}</b>{moment === g && <span className="now">{t.dua.now}</span>}
              </Link></li>
            ))}
          </ul>
        </section>}
        {cases.length > 0 && <section aria-labelledby="cases">
          <h2 id="cases">{t.dua.cases}</h2>
          <div className="strung"><Cord of={cases.length} /><ul className="stones" style={{'--of': cases.length} as CSSProperties}>
            {cases.map(({group, titles}, i) => {
              const x = cases.length > 1 ? (2 * i) / (cases.length - 1) - 1 : 0
              return <li key={group} style={{'--x2': x * x} as CSSProperties}><Link href={url(group)}><Stone group={group} /><span><b>{t.dua.groups[group]}</b><span className="soft small">{titles.join(', ')}</span></span></Link></li>
            })}
          </ul></div>
        </section>}
      </>}
    </div>
  )
}
