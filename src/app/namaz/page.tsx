import type {Metadata} from 'next'
import Link from 'next/link'
import {ViewTransition} from 'react'
import {config} from '@/config'
import {loadContent} from '@/content/load'
import {PRAYERS} from '@/content/schema'
import {t} from '@/i18n/ru'
import {SkyBand} from '@/ui/scene/Land'
import {PRAYER_SKY} from '@/ui/scene/sky'
import {Shell} from '@/ui/Shell'

export const metadata: Metadata = {title: t.prayer.title}
/** Шесть окон: в каждом небо того времени, когда читают этот намаз. */
export default function PrayersPage() {
  const {guides} = loadContent(config.mode)
  return (
    <Shell active="prayer">
      <SkyBand className="top"><div className="wrap"><h1>{t.prayer.title}</h1><p>{t.prayer.text}</p></div></SkyBand>
      <div className="wrap">
        <ul className="windows">
          {PRAYERS.map(id => {
            const g = guides.find(g => g.id === id), view = <ViewTransition name={`prayer-${id}`} share="morph" default="none"><span className="window" aria-hidden="true"><SkyBand sky={PRAYER_SKY[id]} /></span></ViewTransition>
            return <li key={id}>{g ? <Link href={`/namaz/${id}/`}>{view}<b>{t.prayers[id]}</b><span className="soft small">{t.prayer.rakats(g.rakats)}</span></Link> : <div>{view}<b>{t.prayers[id]}</b><span className="soft small">{t.prayer.soon}</span></div>}</li>
          })}
        </ul>
      </div>
      <div className="rug" aria-hidden="true" />
    </Shell>
  )
}
