'use client'
import Link from 'next/link'
import {useDeferredValue, useId} from 'react'
import type {Group} from '@/content/schema'
import {config} from '@/config'
import {t} from '@/i18n/ru'
import {articleUrl} from '@/wiki/links'
import {findArticles, type Row} from '@/wiki/search'
import {Still} from './scene/Shelves'
import {useAsked} from './useAsked'
import {shown} from './stage/list'
import {NearStrip} from './stage/Near'
import {ZakatStrip} from './zakat/ZakatStrip'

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
export function Wiki({rows, zakat}: {rows: Item[]; zakat: boolean}) {
  const {q, ask, box} = useAsked(), id = useId(), asked = useDeferredValue(q).trim(), list = findArticles(asked, rows)
  return (
    <div className="wrap wiki">
      <div className="card find">
        <label htmlFor={id}>{t.wiki.find}</label>
        <input id={id} type="search" autoComplete="off" enterKeyHint="search" placeholder={t.wiki.example} value={q} onChange={e => ask(e.target.value)} ref={box} />
        <p className="small soft" role="status">{!asked ? '' : list.length ? t.wiki.found(list.length) : t.wiki.none}</p>
      </div>
      {asked ? (
        <ul className="answers">{list.map(a => <li key={a.id}><Link href={articleUrl(a.id)} prefetch={false}><b>{a.title}</b><span>{a.lead}</span></Link></li>)}</ul>
      ) : (
        <>
          {zakat && <ZakatStrip always />}
          {shown(config.mode).length > 0 && <NearStrip />}
          <div className="shelves">{GROUPS.flatMap(g => { const on = rows.filter(a => a.group === g); return on.length ? <Shelf key={g} group={g} list={on} /> : [] })}</div>
        </>
      )}
    </div>
  )
}
