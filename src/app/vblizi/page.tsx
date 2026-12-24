import type {Metadata} from 'next'
import {config} from '@/config'
import {loadContent} from '@/content/load'
import {loadQuran} from '@/content/quran'
import {t} from '@/i18n/ru'
import Link from '@/ui/Go'
import {SkyBand} from '@/ui/scene/Land'
import {Shell} from '@/ui/Shell'
import {MORE, shown} from '@/ui/stage/list'
import {Near, type NearLinks} from '@/ui/stage/Near'
import {articleUrl} from '@/wiki/links'

const s = t.stage
export const metadata: Metadata = {title: s.title, description: s.text}

export default function Page() {
  const {articles} = loadContent(config.mode), quran = !!loadQuran(config.mode), links: NearLinks = {}
  const models = shown(config.mode)
  for (const m of models) {
    const more = MORE[m]
    if ('article' in more) { const a = articles.find(x => x.id === more.article); if (a) links[m] = {href: articleUrl(a.id), label: s.article(a.title)} }
    else if (more.page === 'ramadan' || quran) links[m] = {href: `/${more.page}/`, label: s.pages[more.page]}
  }
  return (
    <Shell active="wiki">
      <SkyBand shared className="top"><div className="wrap">
        <Link className="up" href="/enciklopediya/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 5l-7 7 7 7" /></svg>{t.wiki.back}</Link>
        <h1>{s.title}</h1><p>{s.text}</p>
      </div></SkyBand>
      {models.length ? <Near models={models} links={links} /> : <div className="wrap"><p className="card">{s.soon}</p></div>}
    </Shell>
  )
}
