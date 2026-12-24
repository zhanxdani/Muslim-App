import type {Metadata} from 'next'
import {config} from '@/config'
import {loadContent} from '@/content/load'
import {t} from '@/i18n/ru'
import {SkyBand} from '@/ui/scene/Land'
import {Shell} from '@/ui/Shell'
import {Wiki} from '@/ui/Wiki'

export const metadata: Metadata = {title: t.wiki.title, description: t.wiki.text}
export default function WikiPage() {
  const {articles, zakat} = loadContent(config.mode), rows = articles.map(({id, group, title, also, lead}) => ({id, group, title, also, lead}))
  return (
    <Shell active="wiki">
      <SkyBand shared className="top"><div className="wrap"><h1>{t.wiki.title}</h1><p>{t.wiki.text}</p></div></SkyBand>
      {rows.length ? <Wiki rows={rows} zakat={!!zakat} /> : <div className="wrap"><p className="card">{t.wiki.soon}</p></div>}
    </Shell>
  )
}
