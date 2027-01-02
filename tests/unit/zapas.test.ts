import {mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname, join} from 'node:path'
import {afterEach, expect, test} from 'vitest'
import {zapas} from '../../scripts/zapas'

let dir = ''
afterEach(() => rmSync(dir, {recursive: true, force: true}))
/** Маленький собранный сайт. */
function built(base: string, files: Record<string, string> = {}) {
  dir = mkdtempSync(join(tmpdir(), 'put-zapas-'))
  const all = {
    'index.html': `<script src="${base}/_next/static/chunks/a1.js"></script>`, 'index.txt': 'главная', 'namaz/index.html': 'намаз', 'koran/text/1.json': '{"а":1}', 'icon.svg': '<svg/>', 'icon-192.png': 'png',
    'robots.txt': 'User-agent: *', '_next/static/chunks/a1.js': 'a', '_next/static/media/onest-cyrillic-wght.woff2': 'f', '_next/static/media/onest-vietnamese-wght.woff2': 'f', '_next/static/mk000000/_buildManifest.js': 'b', ...files,
  }
  for (const [f, text] of Object.entries(all)) { if (!text) continue; mkdirSync(dirname(join(dir, f)), {recursive: true}); writeFileSync(join(dir, f), text) }
  return zapas(dir)
}
const json = (f: string) => JSON.parse(readFileSync(join(dir, 'zapas', f), 'utf8'))

for (const base of ['', '/ky']) test(`в запасе каждая страница и каждый нужный файл, адреса сборки «${base || '/'}» свои`, () => {
  built(base)
  const list = json('list-mk000000.json') as {packs: [string, string[]][]; files: string[]}
  expect(list.packs.flatMap(([, f]) => f).sort()).toEqual(['icon.svg', 'index.html', 'index.txt', 'koran/text/1.json', 'namaz/index.html'].map(f => `${base}/${f}`))
  expect(list.files).toEqual(['chunks/a1.js', 'media/onest-cyrillic-wght.woff2', 'mk000000/_buildManifest.js'].map(f => `${base}/_next/static/${f}`))
  for (const [name, files] of list.packs) expect(Object.keys(json(name))).toEqual(files)
  expect(Object.assign({}, ...list.packs.map(([name]) => json(name)))[`${base}/namaz/index.html`]).toBe('намаз')
  expect(json('now.json')).toEqual({build: 'mk000000'})
  const sw = readFileSync(join(dir, 'sw.js'), 'utf8')
  expect(sw).toContain(`"${base}/zapas/"`)
})
test('тот же Коран в новой сборке лежит в той же пачке: заново его не качают', () => {
  const koran = () => (json(readdirSync(join(dir, 'zapas')).find(f => f.startsWith('list-'))!) as {packs: [string, string[]][]}).packs.find(([, f]) => f.includes('/koran/text/1.json'))![0]
  built('')
  const was = koran()
  rmSync(dir, {recursive: true})
  built('', {'index.html': '<script src="/_next/static/chunks/b2.js"></script>'})
  expect(koran()).toBe(was)
})
test('служба, которая раздаёт страницы, в новой сборке та же самая: браузеру нечего менять', () => {
  const sw = () => readFileSync(join(dir, 'sw.js'), 'utf8')
  built('')
  const was = sw()
  rmSync(dir, {recursive: true})
  built('', {'index.html': '<script src="/_next/static/chunks/b2.js"></script>', '_next/static/mk100000/_buildManifest.js': 'b', '_next/static/mk000000/_buildManifest.js': ''})
  expect(sw()).toBe(was)
})
