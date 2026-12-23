// Скачивает все 114 сур с QuranEnc: арабский текст, перевод и сноски переводчика, без единой правки.
// npx tsx scripts/fetch-quran.ts. Нужен интернет. Любая перемена снимает отметку имама с перевода.
import {mkdirSync, writeFileSync} from 'node:fs'
import {config} from '../src/config'

type Aya = {sura: string; aya: string; arabic_text: string; translation: string; footnotes: string | null}
const dir = 'content/quran/text'
mkdirSync(dir, {recursive: true})
let total = 0
for (let n = 1; n <= 114; n++) {
  const r = await fetch(`https://quranenc.com/api/v1/translation/sura/${config.quran.key}/${n}`)
  if (!r.ok) throw new Error(`Сура ${n}: ${r.status}`)
  const list = ((await r.json()) as {result: Aya[]}).result
  list.forEach((a, i) => { if (+a.sura !== n || +a.aya !== i + 1 || !a.arabic_text || !a.translation) throw new Error(`Сура ${n}: непорядок в аяте ${i + 1}`) })
  // по строке на аят: так видно, что именно изменилось
  writeFileSync(`${dir}/${n}.json`, `[\n${list.map(a => JSON.stringify([a.arabic_text, a.translation, a.footnotes ?? ''])).join(',\n')}\n]\n`)
  total += list.length
}
console.log(`Суры: 114, аяты: ${total}`)
