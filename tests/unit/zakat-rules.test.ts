import {readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {expect, test} from 'vitest'
import {approve} from '@/content/approve'
import {loadContent} from '@/content/load'
import {Zakat, zakatParts} from '@/content/schema'
import {camels, cattle, flock} from '@/zakat/herd'
import {contentDir, zakat} from './fixtures'

const file = 'zakat/raschet.json'

test('правила без источника, без поля или с числами не по порядку не принимаются', () => {
  const z = zakat()
  expect(Zakat.parse(z).nisab.gold).toBe(85)
  const bad: unknown[] = [
    {...z, nisab: {...z.nisab, sources: []}}, {...z, nisab: {...z.nisab, part: 0}}, {...z, fields: z.fields.slice(1)}, {...z, fields: [...z.fields].reverse()},
    {...z, herd: {...z.herd, sheep: {rows: [[121, 2], [40, 1]], step: 100}}}, {...z, herd: {...z.herd, camels: {rows: [[25, 'а'], [5, 'б']], last: 120}}}, {...z, лишнее: 1},
  ]
  for (const x of bad) expect(() => Zakat.parse(x), JSON.stringify(x).slice(0, 80)).toThrow()
  expect(zakatParts(Zakat.parse(z))).toHaveLength(11)
})
test('до отметки имама расчёта нет на открытом сайте, правка снимает отметку', () => {
  const root = contentDir({[file]: zakat()}), open = () => loadContent('public', root).zakat?.id
  expect(loadContent('preview', root).zakat).toMatchObject({id: 'zakyat-raschet', approved: false})
  expect(open()).toBeUndefined()
  approve(root, 'zakyat-raschet', 'Имам', '2027-01-10')
  expect(open()).toBe('zakyat-raschet')
  writeFileSync(join(root, file), readFileSync(join(root, file), 'utf8').replace('85', '84'))
  expect(open()).toBeUndefined()
  expect(loadContent('preview', contentDir({})).zakat).toBeUndefined()
})
test('книга, которую имам ещё не назвал, не даёт поставить отметку правилам', () => {
  const z = zakat(), root = contentDir({'books.json': [{id: 'quduri', title: 'Мухтасар', status: 'awaiting'}], [file]: {...z, year: {...z.year, sources: [{kind: 'book', bookId: 'quduri', page: '51'}]}}})
  expect(() => approve(root, 'zakyat-raschet', 'Имам', '2027-01-10')).toThrow(/укажите книгу/)
})
test('числа в настоящих правилах те же, что в книге и в ответах муфтиятов', () => {
  const {nisab, herd} = loadContent('preview').zakat!
  expect(nisab).toMatchObject({gold: 85, silver: 595, fineness: 585, part: 40})
  const {rows, step} = herd.sheep
  expect([39, 40, 120, 121, 200, 201, 399, 400, 499, 500, 1000].map(n => flock(n, rows, step))).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 10])
  expect(cattle(29, herd.cattle.one, herd.cattle.two)).toEqual([])
  expect([30, 40, 60, 70, 100].map(n => cattle(n, herd.cattle.one, herd.cattle.two)[0])).toEqual([[1, 0], [0, 1], [2, 0], [1, 1], [2, 1]])
  expect(herd.camels.rows.map(([n]) => n)).toEqual([5, 10, 15, 20, 25, 36, 46, 61, 76, 91])
  expect(camels(4, herd.camels.rows, herd.camels.last)).toBeNull()
  expect(camels(121, herd.camels.rows, herd.camels.last)).toBe('ask')
})
