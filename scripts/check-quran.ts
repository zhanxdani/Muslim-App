// Сверяет каждый аят и его перевод в шагах намаза и в уроках с QuranEnc буква в букву. Нужен интернет.
import {config} from '../src/config'
import {loadContent} from '../src/content/load'

type Aya = {arabic_text: string; translation: string; footnotes: string}
const cache = new Map<string, Promise<Aya>>()
const aya = (sura: number, n: number) => {
  const url = `https://quranenc.com/api/v1/translation/aya/${config.quran.key}/${sura}/${n}`
  if (!cache.has(url)) cache.set(url, fetch(url).then(async r => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return ((await r.json()) as {result: Aya}).result }))
  return cache.get(url)!
}
const span = (sura: number, range: string) => { const [a, b = a] = range.split('-').map(Number); return Promise.all(Array.from({length: b! - a! + 1}, (_, i) => aya(sura, a! + i))) }
let bad = 0, good = 0
const {guides, lessons} = loadContent('preview')
for (const lesson of lessons)
  for (const {id, ayah} of lesson.cards) {
    if (!ayah) continue
    const real = await span(ayah.sura, ayah.aya)
    // сноски переводчика идут следом: слова перевода и его пояснения показываем без изменений
    const notes = real.map(a => a.footnotes.trim()).filter(Boolean)
    const text = [real.map(a => a.translation).join('\n'), ...(notes.length ? [notes.join('\n')] : [])].join('\n\n').trim() // пробел в конце строки загрузчик отрезает
    if (ayah.arabic === real.map(a => a.arabic_text).join('\n') && ayah.translation === text) good++
    else { bad++; console.error(`НЕ СОВПАДАЕТ: ${lesson.id}, ${id}`) }
  }
for (const guide of guides)
  for (const step of guide.steps) {
    const refs = step.sources.flatMap(s => (s.kind === 'quran' ? [s] : []))
    if (!refs.length) continue
    const ayat = (await Promise.all(refs.map(r => span(r.sura, r.aya)))).flat()
    // знак ٱ и надстрочные значки есть только в тексте мусхафа, обычные слова намаза их не содержат;
    // короткий аят может быть и без них, тогда строка должна совпасть с аятом целиком
    const quranLines = (step.arabic.split('\n')).filter(l => /[\u0671\u06e1\u0670\u08f0-\u08f2\u0657\u065e]/.test(l) || ayat.some(a => a.arabic_text === l))
    const ok = quranLines.length > 0 && quranLines.every(l => ayat.some(a => a.arabic_text.includes(l)))
      && ayat.every(a => quranLines.some(l => a.arabic_text.includes(l)))
      && ayat.every(a => step.translation.includes(a.translation) || step.translation.split('\n').some(l => l.length > 20 && a.translation.includes(l)))
    if (ok) good++; else { bad++; console.error(`НЕ СОВПАДАЕТ: ${guide.id}, ${step.id}`) }
  }
console.log(`Аятов в уроках и шагов с аятами: совпало ${good}, не совпало ${bad}`)
process.exit(bad ? 1 : 0)
