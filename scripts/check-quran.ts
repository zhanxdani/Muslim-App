// Сверяет с QuranEnc буква в букву весь раздел «Коран» и каждый аят в уроках, статьях, дуа и шагах намаза. Нужен интернет.
import {QURANS} from '../src/config'
import {loadContent} from '../src/content/load'
import {loadQuran} from '../src/content/quran'
import {quranErrors} from '../src/dua/ayat'

type Aya = {aya: string; arabic_text: string; translation: string; footnotes: string}
const get = async (n: number, key = QURANS.ru.key): Promise<Aya[]> => {
  const url = `https://quranenc.com/api/v1/translation/sura/${key}/${n}`, r = await fetch(url)
  if (!r.ok) throw new Error(`${url}: ${r.status}`)
  return ((await r.json()) as {result: Aya[]}).result
}
// четыре суры за раз: быстро и не тяжело для их сайта
const real: Aya[][] = [], left = Array.from({length: 114}, (_, i) => i + 1)
await Promise.all(Array.from({length: 4}, async () => { for (let n = left.shift(); n; n = left.shift()) real[n] = await get(n) }))
const quran = loadQuran('preview')!
let ayahs = 0, wrong = 0
for (const s of quran.suras) {
  const own = quran.packs.get(s.pack)![s.n]!, src = real[s.n]!
  if (own.length !== src.length) { wrong++; console.error(`НЕ СОВПАДАЕТ число аятов: сура ${s.n}`) }
  src.forEach((a, i) => { if (JSON.stringify(own[i]) === JSON.stringify([a.arabic_text, a.translation, a.footnotes ?? ''])) ayahs++; else { wrong++; console.error(`НЕ СОВПАДАЕТ: ${s.n}:${i + 1}`) } })
}
console.log(`Раздел «Коран»: совпало ${ayahs} аятов, не совпало ${wrong}`)

// кыргызский перевод: тот же источник, другой переводчик
const kyReal: Aya[][] = [], kyLeft = Array.from({length: 114}, (_, i) => i + 1)
await Promise.all(Array.from({length: 4}, async () => { for (let n = kyLeft.shift(); n; n = kyLeft.shift()) kyReal[n] = await get(n, QURANS.ky.key) }))
const ky = loadQuran('preview', undefined, 'ky')!
let kyAyahs = 0
for (const s of ky.suras) {
  const own = ky.packs.get(s.pack)![s.n]!, src = kyReal[s.n]!
  if (own.length !== src.length) { wrong++; console.error(`НЕ СОВПАДАЕТ число аятов в кыргызском переводе: сура ${s.n}`) }
  src.forEach((a, i) => { if (JSON.stringify(own[i]) === JSON.stringify([a.arabic_text, a.translation, a.footnotes ?? ''])) kyAyahs++; else { wrong++; console.error(`НЕ СОВПАДАЕТ кыргызский перевод: ${s.n}:${i + 1}`) } })
}
console.log(`Кыргызский перевод: совпало ${kyAyahs} аятов`)

const span = (sura: number, range: string, from = real) => { const [a, b = a] = range.split('-').map(Number); return Array.from({length: b! - a! + 1}, (_, i) => from[sura]![a! + i - 1]!) }
let bad = 0, good = 0
const {articles, duas, guides, lessons} = loadContent('preview')
const quoted = [...lessons.flatMap(l => l.cards.map(({id, ayah}) => ({place: `${l.id}, ${id}`, ayah, from: real}))), ...articles.map(a => ({place: `статья ${a.id}`, ayah: a.proof.ayah, from: real})),
  // в кыргызских уроках стоят слова кыргызского перевода
  ...loadContent('preview', undefined, 'ky').lessons.flatMap(l => l.cards.map(({id, ayah}) => ({place: `кыргызский урок ${l.id}, ${id}`, ayah, from: kyReal})))]
for (const {place, ayah, from} of quoted) {
  if (!ayah) continue
  const own = span(ayah.sura, ayah.aya, from)
  // сноски переводчика идут следом: слова перевода и его пояснения показываем без изменений
  const notes = own.map(a => (a.footnotes ?? '').trim()).filter(Boolean)
  const text = [own.map(a => a.translation).join('\n'), ...(notes.length ? [notes.join('\n')] : [])].join('\n\n').trim() // пробел в конце строки загрузчик отрезает
  if (ayah.arabic === own.map(a => a.arabic_text).join('\n') && ayah.translation === text) good++
  else { bad++; console.error(`НЕ СОВПАДАЕТ: ${place}`) }
}
for (const guide of guides)
  for (const step of guide.steps) {
    const refs = step.sources.flatMap(s => (s.kind === 'quran' ? [s] : []))
    if (!refs.length) continue
    const ayat = refs.flatMap(r => span(r.sura, r.aya))
    // знак ٱ и надстрочные значки есть только в тексте мусхафа, обычные слова намаза их не содержат;
    // короткий аят может быть и без них, тогда строка должна совпасть с аятом целиком
    const quranLines = (step.arabic.split('\n')).filter(l => /[\u0671\u06e1\u0670\u08f0-\u08f2\u0657\u065e]/.test(l) || ayat.some(a => a.arabic_text === l))
    const ok = quranLines.length > 0 && quranLines.every(l => ayat.some(a => a.arabic_text.includes(l)))
      && ayat.every(a => quranLines.some(l => a.arabic_text.includes(l)))
      && ayat.every(a => step.translation.includes(a.translation) || step.translation.split('\n').some(l => l.length > 20 && a.translation.includes(l)))
    if (ok) good++; else { bad++; console.error(`НЕ СОВПАДАЕТ: ${guide.id}, ${step.id}`) }
  }
// раздел «Коран» выше уже сверен с сайтом, строки дуа сверяем с ним
for (const d of duas) {
  if (!d.sources.some(s => s.kind === 'quran')) continue
  const errors = quranErrors(d, quran)
  if (errors.length) { bad++; for (const e of errors) console.error(`НЕ СОВПАДАЕТ: ${e}`) } else good++
}
console.log(`Аятов в уроках, статьях и дуа и шагов с аятами: совпало ${good}, не совпало ${bad}`)
process.exit(bad + wrong ? 1 : 0)
