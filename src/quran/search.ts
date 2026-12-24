import type {SuraInfo} from '@/content/quran'
import {parsePlace, placeText, type Place} from './place'

/** Русские написания арабских названий расходятся: Йа Син и Ясин, Ихляс и Ихлас, Каусар и Кавсар. Приводим к одному виду. Казахские и киргизские буквы тоже: их часто заменяют русскими. */
export const fold = (s: string) => s.toLowerCase()
  .replace(/[әғқңөұүһі]/g, c => ({ә: 'а', ғ: 'г', қ: 'к', ң: 'н', ө: 'о', ұ: 'у', ү: 'у', һ: 'х', і: 'и'})[c]!)
  .replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[^a-zа-яё0-9\u0621-\u064a]/g, '')
  .replace(/ё/g, 'е').replace(/й?[ая]/g, 'а').replace(/й?[ую]/g, 'у').replace(/в/g, 'у').replace(/э/g, 'е').replace(/[йы]/g, 'и').replace(/[ьъ]/g, '')
  .replace(/(.)\1+/g, '$1')

const rank = (q: string, s: SuraInfo) => {
  const name = fold(s.name), core = fold(s.name.replace(/^[А-Я][а-я]+-/, ''))
  if (name === q || core === q) return 0
  if (name.startsWith(q) || core.startsWith(q)) return 1
  if (name.includes(q)) return 2
  const means = s.means ?? ''
  if (means.split(' ').some(w => fold(w).startsWith(q))) return 3
  return fold(means).includes(q) || (s.also ?? '').split(',').some(w => fold(w).includes(q)) || fold(s.arabic).includes(q) ? 4 : 9
}
/** Номер, название по-русски или по-арабски, смысл названия или место «2:255». */
export function findSura(query: string, suras: SuraInfo[]): {list: SuraInfo[]; ayah?: Place} {
  const text = query.trim(), at = /^(\d{1,3})\s*[:.,\s]\s*(\d{1,3})$/.exec(text)
  if (at) {
    const p = parsePlace(placeText(+at[1]!, +at[2]!)), s = p && suras[p.s - 1]
    return s && p.a <= s.ayahs ? {list: [s], ayah: p} : {list: []}
  }
  if (/^\d+$/.test(text)) return {list: suras.filter(s => s.n === +text)}
  const q = fold(text)
  if (!q) return {list: text ? [] : suras}
  return {list: suras.map(s => ({s, r: rank(q, s)})).filter(x => x.r < 9).sort((a, b) => a.r - b.r || a.s.n - b.s.n).map(x => x.s)}
}
