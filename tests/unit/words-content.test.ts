import {cpSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {expect, test} from 'vitest'
import {approve} from '@/content/approve'
import {loadContent} from '@/content/load'
import type {Words} from '@/content/schema'
import {spell} from '@/content/words'
import {glued} from '@/quran/translit'

const ru = loadContent('preview'), ky = loadContent('preview', undefined, 'ky')
const one = (s: string) => s.replace(/\s+/g, ' ')
const copy = () => { const root = mkdtempSync(join(tmpdir(), 'put-')); cpSync('content', root, {recursive: true}); return root }
/** Меняет файл слов и отдаёт корень с этой правкой. */
function spoil(change: (w: Words) => void) {
  const root = copy(), file = join(root, 'words/slova.json'), data = JSON.parse(readFileSync(file, 'utf8')) as Words
  change(data); writeFileSync(file, JSON.stringify(data))
  return () => loadContent('preview', root)
}

test('есть слова для каждого места намаза, в том порядке, в каком их говорят', () => {
  const fajr = ru.guides.find(g => g.id === 'fajr')!, ids = ru.words!.items.flatMap(w => ('guide' in w && w.guide === 'fajr' ? [w.step] : []))
  expect(ids).toEqual(fajr.steps.map(s => s.id).filter(id => ids.includes(id)))
  // всё, что говорят в любом из шести намазов, есть здесь или среди сур
  const said = new Set(spell(ru.words!, ru.guides, ru.duas).map(w => w.parts.map(p => p.arabic).join(' ')))
  const rest = new Set(ru.guides.flatMap(g => g.steps).filter(s => !said.has(one(s.arabic)) && !s.sources.some(x => x.kind === 'quran')).map(s => s.id))
  expect([...rest]).toEqual([])
})
test('слова те же, что в намазе по шагам: арабский, чтение и перевод до последней буквы', () => {
  for (const c of [ru, ky]) for (const w of spell(c.words!, c.guides, c.duas)) {
    const raw = c.words!.items.find(x => x.id === w.id)!, from = 'guide' in raw ? c.guides.find(g => g.id === raw.guide)!.steps.find(s => s.id === raw.step)! : c.duas.find(d => d.id === raw.dua)!
    expect(w.parts.map(p => p.arabic).join(' '), w.id).toBe(one(from.arabic))
    expect(w.parts.map(p => glued(p.words)).join(' '), w.id).toBe(one(from.translit))
    for (const p of w.parts) expect(p.arabic.split(' ').length, w.id).toBe(p.words.length)
    expect(w.title, w.id).toBe(from.title)
    // ни одна строка не длиннее самого длинного аята в «Учить наизусть»
    for (const p of w.parts) expect(p.words.length, w.id).toBeLessThanOrEqual(11)
  }
})
test('по-кыргызски те же строки, свой у них только перевод', () => {
  const lines = (c: typeof ru) => c.words!.items.map(w => ({...w, parts: w.parts.map(p => p.words)}))
  expect(lines(ky)).toEqual(lines(ru))
  // где порядок слов другой, две строки делят один перевод
  const s = ky.words!.items.find(w => w.id === 'salawat')!.parts
  expect(s[1]!.sense).toBe(s[0]!.sense)
})
test('расхождение с намазом не даёт собрать сайт', () => {
  expect(spoil(w => { w.items[1]!.parts[0]!.words.pop() })).toThrow('slova: sana не совпадает с намазом: число слов')
  expect(spoil(w => { w.items[1]!.parts[0]!.words[2] = 'ва бихамдик,' })).toThrow('slova: sana не совпадает с намазом: чтение')
  expect(spoil(w => { w.items[1]!.parts[0]!.sense = 'Другой перевод.' })).toThrow('slova: sana не совпадает с намазом: перевод')
  expect(spoil(w => { (w.items[1] as {step: string}).step = 'r9-net' })).toThrow('slova: sana: нет такого места')
})
test('отметка имама: своя, и слетает, когда меняют сам намаз', () => {
  const root = copy(), books = join(root, 'books.json')
  expect(loadContent('public', root).words).toBeUndefined()
  writeFileSync(books, readFileSync(books, 'utf8').replaceAll('"awaiting"', '"approved"'))
  expect(approve(root, 'slova', 'Имам', '2027-01-11')).toBe('words/slova.json')
  // строки проверены, а сам намаз ещё нет: в открытую сборку они не идут
  expect(loadContent('public', root).words).toBeUndefined()
  for (const id of ['fajr', 'witr', 'dua-antassalam', 'dua-tahlil', 'dua-ainni']) approve(root, id, 'Имам', '2027-01-11')
  for (const a of loadContent('preview', root).assets) approve(root, a.id, 'Имам', '2027-01-11')
  expect(loadContent('public', root).words?.approved).toBe(true)
  expect(loadContent('public', root, 'ky').words).toBeUndefined()
  const file = join(root, 'prayers/fajr.json'), fajr = JSON.parse(readFileSync(file, 'utf8')) as {steps: {id: string; note: string}[]}
  fajr.steps[0]!.note += ' Ещё одно слово.'
  writeFileSync(file, JSON.stringify(fajr))
  approve(root, 'fajr', 'Имам', '2027-01-11')
  expect(loadContent('public', root).words).toBeUndefined()
}, 60_000)
