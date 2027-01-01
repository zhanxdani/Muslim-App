import type {Quran} from '@/content/quran'
import type {Dua} from '@/content/schema'

/** Эти знаки есть только в тексте мусхафа, в обычных словах дуа их нет. */
const SIGNS = /[\u0671\u06e1\u0670\u08f0-\u08f2\u0657\u065e]/
/** Перевод без номеров сносок: сами сноски стоят в разделе «Коран». */
export const plainSense = (s: string) => s.replace(/\s?\[\d+\]/g, '')
/** Строки из Корана должны быть частью названных аятов, а перевод частью перевода этих аятов. Возвращает то, что не сошлось. */
export function quranErrors(d: Pick<Dua, 'id' | 'arabic' | 'translation' | 'sources'>, quran: Quran): string[] {
  const whole = d.sources[0]!.kind === 'quran', lines = d.arabic.split('\n'), sense = d.translation.split('\n')
  const ayat = d.sources.flatMap(s => {
    if (s.kind !== 'quran') return []
    const [from = 0, to = from] = s.aya.split('-').map(Number), pack = quran.suras.find(x => x.n === s.sura)!.pack, sura = quran.packs.get(pack)![s.sura]!
    return sura.slice(from - 1, to)
  })
  return lines.flatMap((line, i) => {
    if (!whole && !SIGNS.test(line)) return []
    // внутри аята первая буква удваивается от слияния с предыдущим словом, отдельно от него нет
    const merged = `${line[0]}\u0651${line.slice(1)}`, of = ayat.filter(([arabic]) => arabic.includes(line) || arabic.includes(merged))
    if (!of.length) return [`${d.id}: строки нет в аяте: ${line}`]
    const said = sense.length === lines.length ? [sense[i]!] : sense
    return of.some(([, tr]) => said.some(x => tr.includes(x) || plainSense(tr).includes(x))) ? [] : [`${d.id}: перевод не из аята: ${said.join(' / ')}`]
  })
}
