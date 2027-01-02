import {glued} from '@/quran/translit'
import type {Dua, PoseId, PrayerGuide, Words} from './schema'

/** Слова намаза, готовые к занятию. pose: в каком положении их говорят, quran: есть ли среди них аят. */
export type Spelled = {id: string; title: string; pose: PoseId | null; group: 'prayer' | 'witr' | 'after'; href: string; quran: boolean; parts: {arabic: string; words: string[]; sense: string}[]}
const one = (s: string) => s.replace(/\s+/g, ' ').trim()
/** В переводе аята стоит его номер, в строке он не нужен. */
const plainAyah = (s: string) => one(s.replace(/^\d+\. /gm, ''))

/** Складывает строки с текстом намаза. Если хоть буква разошлась, сайт не собирается: слова намаза не пишут второй раз от руки. */
export function spell({id, items}: Pick<Words, 'id' | 'items'>, guides: Pick<PrayerGuide, 'id' | 'steps'>[], duas: Pick<Dua, 'id' | 'title' | 'arabic' | 'translit' | 'translation' | 'sources'>[]): Spelled[] {
  return items.map(w => {
    const step = 'guide' in w ? guides.find(g => g.id === w.guide)?.steps.find(s => s.id === w.step) : undefined, from = 'guide' in w ? step : duas.find(d => d.id === w.dua)
    if (!from) throw new Error(`${id}: ${w.id}: нет такого места`)
    const arabic = one(from.arabic).split(' '), senses = w.parts.map(p => p.sense).filter((s, i, all) => s !== all[i - 1])
    const wrong = arabic.length !== w.parts.flatMap(p => p.words).length ? 'число слов' : w.parts.map(p => glued(p.words)).join(' ') !== one(from.translit) ? 'чтение' : senses.join(' ') !== plainAyah(from.translation) ? 'перевод' : null
    if (wrong) throw new Error(`${id}: ${w.id} не совпадает с намазом: ${wrong}`)
    let at = 0
    return {
      id: w.id, title: from.title, pose: step?.pose ?? null, group: !('guide' in w) ? 'after' : w.guide === 'witr' ? 'witr' : 'prayer',
      href: 'guide' in w ? `/namaz/${w.guide}/#${w.step}` : `/dua/after/#${w.dua}`, quran: from.sources.some(s => s.kind === 'quran'),
      parts: w.parts.map(({words, sense}) => ({arabic: arabic.slice(at, (at += words.length)).join(' '), words, sense})),
    }
  })
}
