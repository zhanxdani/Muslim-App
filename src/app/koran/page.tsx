import type {Metadata} from 'next'
import {config} from '@/config'
import {siteLearn} from '@/content/learn'
import {loadQuran} from '@/content/quran'
import {LANG} from '@/i18n/lang'
import {t} from '@/i18n/ru'
import {SkyBand} from '@/ui/scene/Land'
import {Shell} from '@/ui/Shell'
import {SuraList} from '@/ui/SuraList'

export const metadata: Metadata = {title: t.quran.title}
export default function QuranPage() {
  const quran = loadQuran(config.mode, undefined, LANG)
  return (
    <Shell active="quran">
      <SkyBand shared className="top"><div className="wrap"><h1>{t.quran.title}</h1><p>{t.quran.text}</p></div></SkyBand>
      {quran ? <SuraList suras={quran.suras} about={quran.about} approved={quran.approved} review={quran.review} learn={!!siteLearn()} /> : <div className="wrap"><p className="card">{t.quran.soon}</p></div>}
    </Shell>
  )
}
