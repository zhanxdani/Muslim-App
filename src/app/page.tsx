import {config} from '@/config'
import {loadContent} from '@/content/load'
import {shelves} from '@/dua/shelves'
import {Home} from '@/ui/Home'
import {Shell} from '@/ui/Shell'
export default function HomePage() {
  const {lessons, tests, art, duas, zakat} = loadContent(config.mode)
  return <Shell active="path"><Home lessons={lessons.map(({id, stage, title, minutes, cards, questions}) => ({id, stage, title, minutes, steps: cards.length + questions.length}))} tests={tests.map(t => t.stage)} cub={art['hero-cub']} duas={shelves(duas).map(s => s.group)} zakat={!!zakat} /></Shell>
}
