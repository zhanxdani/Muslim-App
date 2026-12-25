// Скачивает все 114 сур с QuranEnc: арабский текст, перевод и сноски переводчика, без единой правки.
// npx tsx scripts/fetch-quran.ts [ky]. Нужен интернет. Для ky заодно собирает suras.json: названия и места сур берутся из русского файла. Любая перемена снимает отметку имама с перевода.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {QURANS} from '../src/config'
import {quranDir} from '../src/content/quran'
import type {Lang} from '../src/i18n/lang'

type Aya = {sura: string; aya: string; arabic_text: string; translation: string; footnotes: string | null}
const lang: Lang = process.argv[2] === 'ky' ? 'ky' : 'ru', home = `content/${quranDir(lang)}`, dir = `${home}/text`
mkdirSync(dir, {recursive: true})
let total = 0
for (let n = 1; n <= 114; n++) {
  const r = await fetch(`https://quranenc.com/api/v1/translation/sura/${QURANS[lang].key}/${n}`)
  if (!r.ok) throw new Error(`Сура ${n}: ${r.status}`)
  const list = ((await r.json()) as {result: Aya[]}).result
  list.forEach((a, i) => { if (+a.sura !== n || +a.aya !== i + 1 || !a.arabic_text || !a.translation) throw new Error(`Сура ${n}: непорядок в аяте ${i + 1}`) })
  // по строке на аят: так видно, что именно изменилось
  writeFileSync(`${dir}/${n}.json`, `[\n${list.map(a => JSON.stringify([a.arabic_text, a.translation, a.footnotes ?? ''])).join(',\n')}\n]\n`)
  total += list.length
}
console.log(`Суры: 114, аяты: ${total}`)
if (lang === 'ky' && !existsSync(`${home}/suras.json`)) {
  const ru = JSON.parse(readFileSync('content/quran/suras.json', 'utf8')) as {suras: {n: number; name: string; arabic: string; place: string}[]}
  // русские значения названий («Корова») не переносим: кыргызские названия пусть даст имам
  writeFileSync(`${home}/suras.json`, JSON.stringify({id: 'koran', about: [], suras: ru.suras.map(({n, name, arabic, place}) => ({n, name, arabic, place})), review: null}, null, 2) + '\n')
}
