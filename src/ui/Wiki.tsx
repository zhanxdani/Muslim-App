'use client'
import Link from 'next/link'
import {useDeferredValue, useId, useLayoutEffect, useState} from 'react'
import type {Group} from '@/content/schema'
import {t} from '@/i18n/ru'
import {articleUrl} from '@/wiki/links'
import {findArticles, type Row} from '@/wiki/search'
import {Still} from './scene/Shelves'

type Item = Row & {group: Group}
const GROUPS = Object.keys(t.wiki.groups) as Group[]

function Shelf({group, list}: {group: Group; list: Item[]}) {
  const id = useId()
  return (
    <section className="shelf" aria-labelledby={id}>
      <Still group={group} />
      <h2 id={id}>{t.wiki.groups[group]}</h2>
      <ul>{list.map(a => <li key={a.id}><Link href={articleUrl(a.id)} prefetch={false}>{a.title}</Link></li>)}</ul>
    </section>
  )
}
/** Полки со статьями. Пока человек ищет, вместо полок стоят ответы. */
export function Wiki({rows}: {rows: Item[]}) {
  const [q, setQ] = useState(''), id = useId(), asked = useDeferredValue(q).trim(), list = findArticles(asked, rows)
  // запрос живёт в адресе: кнопка «назад» возвращает из статьи к тем же ответам
  useLayoutEffect(() => { const was = new URLSearchParams(location.search).get('q'); if (was) setQ(was) }, [])
  const ask = (text: string) => { setQ(text); history.replaceState(history.state, '', text.trim() ? `?q=${encodeURIComponent(text)}` : location.pathname) }
  return (
    <div className="wrap wiki">
      <div className="card find">
        <label htmlFor={id}>{t.wiki.find}</label>
        <input id={id} type="search" autoComplete="off" enterKeyHint="search" placeholder={t.wiki.example} value={q} onChange={e => ask(e.target.value)} />
        <p className="small soft" role="status">{!asked ? '' : list.length ? t.wiki.found(list.length) : t.wiki.none}</p>
      </div>
      {asked ? (
        <ul className="answers">{list.map(a => <li key={a.id}><Link href={articleUrl(a.id)} prefetch={false}><b>{a.title}</b><span>{a.lead}</span></Link></li>)}</ul>
      ) : (
        <div className="shelves">{GROUPS.flatMap(g => { const on = rows.filter(a => a.group === g); return on.length ? <Shelf key={g} group={g} list={on} /> : [] })}</div>
      )}
    </div>
  )
}
