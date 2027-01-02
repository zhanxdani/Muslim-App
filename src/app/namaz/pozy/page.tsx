import type {Metadata} from 'next'
import {plain} from '@/content/plain'
import {siteContent} from '@/content/site'
import {loadQuran} from '@/content/quran'
import {config} from '@/config'
import {t} from '@/i18n/ru'
import Link from '@/ui/Go'
import {SkyBand} from '@/ui/scene/Land'
import {Shell} from '@/ui/Shell'
import {figureShown} from '@/ui/stage/list'
import {Moves, type Move} from '@/ui/stage/Moves'

const f = t.figure
export const metadata: Metadata = {title: f.title, description: f.text}
/** Утренний намаз как одно движение: подряд идут только шаги, в которых меняется положение тела. Названия и пояснения берутся из самих шагов. */
export default function Page() {
  const {guides, art, books} = siteContent(), guide = guides.find(g => g.id === 'fajr'), moves: Move[] = []
  for (const s of guide?.steps ?? []) {
    if (moves.at(-1)?.pose === s.pose) continue
    const first = moves.find(m => m.pose === s.pose), [head = s.title, tail] = s.title.split(': ')
    // «Стояние: восхваление» здесь просто «Стояние», а «Завершение: приветствие» это «Приветствие»
    const name = tail === undefined ? s.title : first ? first.name : s.pose === 'salam' ? tail[0]!.toUpperCase() + tail.slice(1) : head
    moves.push({id: s.id, pose: s.pose, rakat: s.rakat, name, note: s.note, bySex: s.bySex, sources: plain(s.sources)})
  }
  return (
    <Shell active="prayer">
      <SkyBand shared className="top"><div className="wrap">
        <Link className="up" href="/namaz/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 5l-7 7 7 7" /></svg>{f.back}</Link>
        <h1>{f.title}</h1><p>{f.text}</p>
      </div></SkyBand>
      {guide && figureShown(config.mode) ? <Moves moves={moves} rakats={guide.rakats} title={guide.title} approved={guide.approved} review={guide.review} books={books} quran={!!loadQuran(config.mode)} art={Object.fromEntries(Object.entries(art).filter(([id]) => id.startsWith('pose-')))} />
        : <div className="wrap"><p className="card">{f.soon}</p></div>}
    </Shell>
  )
}
