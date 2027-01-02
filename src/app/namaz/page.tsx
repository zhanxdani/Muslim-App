import type {Metadata} from 'next'
import Link from '@/ui/Go'
import {siteWords} from '@/content/learn'
import {siteContent} from '@/content/site'
import {config} from '@/config'
import {PRAYERS} from '@/content/schema'
import {t} from '@/i18n/ru'
import {DuaStrip} from '@/ui/DuaStrip'
import {WordsDoor} from '@/ui/learn/LearnDoor'
import {QiblaStrip} from '@/ui/qibla/QiblaStrip'
import {SkyBand} from '@/ui/scene/Land'
import {PRAYER_SKY} from '@/ui/scene/sky'
import {Shell} from '@/ui/Shell'
import {figureShown} from '@/ui/stage/list'
import {MovesDoor} from '@/ui/stage/Moves'

export const metadata: Metadata = {title: t.prayer.title}
/** Шесть окон: в каждом небо того времени, когда читают этот намаз. */
export default function PrayersPage() {
  const {guides, duas, art} = siteContent()
  return (
    <Shell active="prayer">
      <SkyBand shared className="top"><div className="wrap"><h1>{t.prayer.title}</h1><p>{t.prayer.text}</p></div></SkyBand>
      <div className="wrap">
        <ul className="windows">
          {PRAYERS.map(id => {
            const g = guides.find(g => g.id === id), view = <span className="window" aria-hidden="true"><SkyBand sky={PRAYER_SKY[id]} /></span>
            return <li key={id}>{g ? <Link href={`/namaz/${id}/`}>{view}<b>{t.prayers[id]}</b><span className="soft small">{t.prayer.rakats(g.rakats)}</span></Link> : <div>{view}<b>{t.prayers[id]}</b><span className="soft small">{t.prayer.soon}</span></div>}</li>
          })}
        </ul>
      </div>
      <div className="strips">{figureShown(config.mode) && guides.some(g => g.id === 'fajr') && <MovesDoor art={art['pose-ruku-male']!} />}{siteWords() && <WordsDoor />}<QiblaStrip />{duas.length > 0 && <DuaStrip />}</div>
      <div className="rug" aria-hidden="true" />
    </Shell>
  )
}
