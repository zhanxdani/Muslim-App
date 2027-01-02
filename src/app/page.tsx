import {siteLearn} from '@/content/learn'
import {siteContent} from '@/content/site'
import {shelves} from '@/dua/shelves'
import {Home} from '@/ui/Home'
import {Shell} from '@/ui/Shell'
export default function HomePage() {
  const {lessons, tests, art, duas, zakat} = siteContent()
  return <Shell active="path"><Home lessons={lessons.map(({id, stage, title, minutes, cards, questions}) => ({id, stage, title, minutes, steps: cards.length + questions.length}))} tests={tests.map(t => t.stage)} cub={art['hero-cub']} duas={shelves(duas).map(s => s.group)} zakat={!!zakat} learn={siteLearn()?.suras.map(({info: {n, name, ayahs}}) => ({n, name, ayahs})) ?? []} /></Shell>
}
