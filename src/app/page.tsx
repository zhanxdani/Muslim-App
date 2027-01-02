import {siteLearn, siteWords} from '@/content/learn'
import {siteContent} from '@/content/site'
import {shelves} from '@/dua/shelves'
import {Home} from '@/ui/Home'
import {Shell} from '@/ui/Shell'
export default function HomePage() {
  const {lessons, tests, art, duas, zakat} = siteContent()
  return <Shell active="path"><Home lessons={lessons.map(({id, stage, title, minutes, cards, questions}) => ({id, stage, title, minutes, steps: cards.length + questions.length}))} tests={tests.map(t => t.stage)} cub={art['hero-cub']} duas={shelves(duas).map(s => s.group)} zakat={!!zakat} suras={siteLearn()?.suras.map(({info: {n, name, ayahs}}) => ({id: String(n), name, of: ayahs, href: `/koran/naizust/${n}/`})) ?? []} words={siteWords()?.items.map(({id, title, parts}) => ({id, name: title, of: parts.length, href: `/namaz/naizust/${id}/`})) ?? []} /></Shell>
}
