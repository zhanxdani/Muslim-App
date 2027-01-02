import type {Metadata} from 'next'
import {learnAt, siteLearn, siteWords} from '@/content/learn'
import {siteContent} from '@/content/site'
import {t} from '@/i18n/ru'
import {WordsList, type Line, type Stance} from '@/ui/learn/WordsList'
import {SkyBand} from '@/ui/scene/Land'
import {Shell} from '@/ui/Shell'

export const metadata: Metadata = {title: t.words.title}
/** Намаз сверху вниз: положение и то, что в нём говорят. Суры стоят на своих местах и ведут в «Коран». */
export default function WordsPage() {
  const words = siteWords(), {guides, art} = siteContent(), at = learnAt(), stances: Stance[] = []
  const put = (group: Stance['group'], pose: Stance['pose'], line: Line) => {
    const last = stances.at(-1)
    if (last?.group === group && last.pose === pose) last.lines.push(line)
    else stances.push({group, pose, lines: [line]})
  }
  const own = new Map(words?.items.map(w => [w.id, w])), shown = new Set<string>()
  for (const s of guides.find(g => g.id === 'fajr')?.steps ?? []) {
    const to = at(s.arabic), word = to && own.get(to.id)
    if (!to || shown.has(to.id) || (!word && s.rakat > 1)) continue
    shown.add(to.id)
    put('prayer', s.pose, {...to, title: s.title, arabic: word?.parts[0]!.arabic ?? ''})
  }
  for (const w of words?.items ?? []) if (!shown.has(w.id)) put(w.group, w.pose, {id: w.id, title: w.title, of: w.parts.length, href: `/namaz/naizust/${w.id}/`, arabic: w.parts[0]!.arabic})
  const poses = new Set(stances.map(s => s.pose))
  return (
    <Shell active="prayer">
      <SkyBand shared className="top"><div className="wrap"><h1>{t.words.title}</h1><p>{t.words.text}</p></div></SkyBand>
      {words ? <WordsList stances={stances} art={Object.fromEntries(Object.entries(art).filter(([id]) => poses.has(id.split('-')[1] as never)))} suras={!!siteLearn()} approved={words.approved} review={words.review} />
        : <div className="wrap"><p className="card">{t.learn.soon}</p></div>}
    </Shell>
  )
}
