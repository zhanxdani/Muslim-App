import {loadContent} from '../src/content/load'
import {loadQuran} from '../src/content/quran'

try {
  const {entries, assets} = loadContent('preview')
  const ky = loadContent('preview', undefined, 'ky').entries.filter(e => e.file.startsWith('ky/')).map(e => ({...e, id: `ky:${e.id}`}))
  const rows = [...entries, ...ky, ...assets, {id: 'koran', file: 'quran/suras.json и quran/text', approved: loadQuran('preview')!.approved}, {id: 'koran-ky', file: 'quran-ky/suras.json и quran-ky/text', approved: loadQuran('preview', undefined, 'ky')!.approved}]
  for (const r of rows) console.log(`${r.approved ? 'проверен   ' : 'НЕ ПРОВЕРЕН'}  ${r.id.padEnd(24)} ${r.file}`)
  console.log(`\nПроверено имамом: ${rows.filter(r => r.approved).length} из ${rows.length}`)
} catch (e) {
  console.error((e as Error).message)
  process.exit(1)
}
