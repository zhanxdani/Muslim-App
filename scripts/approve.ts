import {join} from 'node:path'
import {parseArgs} from 'node:util'
import {approve} from '../src/content/approve'

const {values, positionals} = parseArgs({allowPositionals: true, options: {by: {type: 'string'}, date: {type: 'string'}}})
const id = positionals[0]
if (!id || !values.by || !values.date) {
  console.error('Так: npm run approve -- <номер> --by "<имя имама>" --date ГГГГ-ММ-ДД')
  process.exit(1)
}
try {
  console.log(`Отметка стоит: ${approve(join(process.cwd(), 'content'), id, values.by, values.date)}`)
} catch (e) {
  console.error((e as Error).message)
  process.exit(1)
}
