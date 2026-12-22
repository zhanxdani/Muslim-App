import type {Metadata} from 'next'
import Link from 'next/link'
import {config} from '@/config'
import {loadContent} from '@/content/load'
import {PRAYERS} from '@/content/schema'
import {t} from '@/i18n/ru'
import {Shell} from '@/ui/Shell'

export const metadata: Metadata = {title: t.prayer.title}
export default function PrayersPage() {
  const {guides} = loadContent(config.mode)
  return (
    <Shell active="prayer">
      <h1>{t.prayer.title}</h1>
      <p>{t.prayer.text}</p>
      <ul className="rows">
        {PRAYERS.map(id => {
          const g = guides.find(g => g.id === id)
          return <li key={id}>{g ? <Link href={`/namaz/${id}/`}><b>{t.prayers[id]}</b><span className="soft small">{t.prayer.rakats(g.rakats)}</span></Link> : <div><span>{t.prayers[id]}</span><span className="soft small">{t.prayer.soon}</span></div>}</li>
        })}
      </ul>
    </Shell>
  )
}
