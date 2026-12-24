import type {Metadata} from 'next'
import {config} from '@/config'
import {loadContent} from '@/content/load'
import {DUA_GROUPS} from '@/content/schema'
import {shelf, shelves} from '@/dua/shelves'
import {t} from '@/i18n/ru'
import {BeadsDoor, DuaShelves} from '@/ui/DuaShelves'
import Link from '@/ui/Go'
import {SkyBand} from '@/ui/scene/Land'
import {Shell} from '@/ui/Shell'

export const metadata: Metadata = {title: t.dua.title, description: t.dua.text}
export default function DuaPage() {
  const {duas} = loadContent(config.mode), on = shelves(duas), zikr = on.some(s => s.group === 'zikr')
  // одно дуа бывает на нескольких полках, в поиске оно одно
  const rows = duas.map(d => ({id: d.id, title: d.title, also: d.also ?? [], lead: d.when, group: DUA_GROUPS.find(g => d.places.some(p => p.group === g))!}))
  return (
    <Shell active="prayer">
      <SkyBand shared className="top dua-top">
        <div className="wrap"><h1>{t.dua.title}</h1><p>{t.dua.text}</p>{zikr && <Link href="/dua/chetki/" className="chip">{t.dua.openBeads}</Link>}</div>
        <BeadsDoor />
      </SkyBand>
      {on.length ? <DuaShelves shelves={on.map(({group}) => ({group, titles: shelf(duas, group).slice(0, 3).map(d => d.title)}))} rows={rows} /> : <div className="wrap wiki"><p className="card">{t.dua.soon}</p></div>}
    </Shell>
  )
}
