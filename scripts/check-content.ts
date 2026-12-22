import {loadContent} from '../src/content/load'

try {
  const {entries, assets} = loadContent('preview')
  const rows = [...entries, ...assets]
  for (const r of rows) console.log(`${r.approved ? 'проверен   ' : 'НЕ ПРОВЕРЕН'}  ${r.id.padEnd(24)} ${r.file}`)
  console.log(`\nПроверено имамом: ${rows.filter(r => r.approved).length} из ${rows.length}`)
} catch (e) {
  console.error((e as Error).message)
  process.exit(1)
}
