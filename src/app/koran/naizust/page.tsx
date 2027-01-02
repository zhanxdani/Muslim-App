import type {Metadata} from 'next'
import {plain} from '@/content/plain'
import {siteContent} from '@/content/site'
import {siteLearn, siteWords} from '@/content/learn'
import {t} from '@/i18n/ru'
import {LearnList} from '@/ui/learn/LearnList'
import {SkyBand} from '@/ui/scene/Land'
import {Shell} from '@/ui/Shell'

export const metadata: Metadata = {title: t.learn.title}
export default function LearnPage() {
  const learn = siteLearn(), books = siteContent().books.filter(b => learn?.tips.some(x => x.sources.some(s => s.kind === 'book' && s.bookId === b.id)))
  return (
    <Shell active="quran">
      <SkyBand shared className="top"><div className="wrap"><h1>{t.learn.title}</h1><p>{t.learn.text}</p></div></SkyBand>
      {learn ? <LearnList suras={learn.suras.map(({info: {n, name, means, arabic, ayahs}, lesson}) => ({n, name, means, arabic, ayahs, lesson: !!lesson}))} tips={plain(learn.tips)} books={books} quran words={!!siteWords()} approved={learn.approved} review={learn.review} />
        : <div className="wrap"><p className="card">{t.learn.soon}</p></div>}
    </Shell>
  )
}
