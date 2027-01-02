import {cpSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {expect, test} from 'vitest'
import {approve} from '@/content/approve'
import {loadContent} from '@/content/load'
import {loadQuran} from '@/content/quran'
import {glued, read} from '@/quran/translit'

const ru = loadContent('preview'), ky = loadContent('preview', undefined, 'ky'), quran = loadQuran('preview')!
const ayahs = (n: number) => quran.packs.get(quran.suras[n - 1]!.pack)![n]!.map(a => a[0])
const bare = (s: string) => s.toLowerCase().replace(/[.,]/g, '')

test('чтение каждой суры выведено из арабского текста, а не написано от руки', () => {
  expect(ru.learn!.suras.map(s => s.n)).toEqual([1, 108, 112, 113, 114, 105, 106, 107, 109, 110, 111])
  for (const s of ru.learn!.suras) ayahs(s.n).forEach((a, i) => expect(s.words[i]!.map(bare), `${s.n}:${i + 1}`).toEqual(read(a, `${s.n}:${i + 1}`)))
})
test('в уроках и намазах суры читаются так же, до запятой', () => {
  const lines = (n: number) => ru.learn!.suras.find(s => s.n === n)!.words.map(glued), steps = ru.guides.flatMap(g => g.steps), dua = (id: string) => ru.duas.find(d => d.id === id)!.translit
  expect(lines(1).slice(1).join('\n')).toBe(steps.find(s => s.id === 'r1-fatiha')!.translit)
  expect(lines(108).join('\n')).toBe(steps.find(s => s.id === 'r1-sura')!.translit)
  for (const [n, id] of [[112, 'dua-ihlyas'], [113, 'dua-falyak'], [114, 'dua-nas']] as const) expect(lines(n).join('\n')).toBe(dua(id))
  // те же суры словами урока
  for (const s of ru.learn!.suras.filter(s => s.lesson)) expect(ru.lessons.some(l => l.id === s.lesson), `${s.n}`).toBe(true)
  const short = ru.lessons.find(l => l.id === 'prayer-06')!.cards.map(c => c.body).join(' ')
  for (const n of [108, 112, 113, 114]) expect(short).toContain(lines(n).join(' ').slice(0, -1))
})
test('по-кыргызски те же суры и то же чтение, а советы свои', () => {
  expect(ky.learn!.suras).toEqual(ru.learn!.suras)
  expect(ky.learn!.tips.map(t => t.sources)).toEqual(ru.learn!.tips.map(t => t.sources))
  ky.learn!.tips.forEach((t, i) => expect(t.text).not.toBe(ru.learn!.tips[i]!.text))
})
test('без отметки имама в открытой сборке заучивания нет, отметка ставится на каждый язык своя', () => {
  const root = mkdtempSync(join(tmpdir(), 'put-'))
  cpSync('content', root, {recursive: true})
  expect(loadContent('public', root).learn).toBeUndefined()
  expect(() => approve(root, 'naizust', 'Имам', '2027-01-11')).toThrow('сначала укажите книгу')
  const books = join(root, 'books.json')
  writeFileSync(books, readFileSync(books, 'utf8').replaceAll('"awaiting"', '"approved"'))
  expect(approve(root, 'naizust', 'Имам', '2027-01-11')).toBe('learn/naizust.json')
  expect(loadContent('public', root).learn?.approved).toBe(true)
  expect(loadContent('public', root, 'ky').learn).toBeUndefined()
  expect(approve(root, 'ky:naizust', 'Имам', '2027-01-11')).toBe('ky/learn/naizust.json')
  expect(loadContent('public', root, 'ky').learn?.approved).toBe(true)
  // пропало слово: сайт не соберётся
  const file = join(root, 'learn/naizust.json'), data = JSON.parse(readFileSync(file, 'utf8')) as {suras: {words: string[][]}[]}
  data.suras[1]!.words[2]!.pop()
  writeFileSync(file, JSON.stringify(data))
  expect(() => loadContent('preview', root)).toThrow('в суре 108 не сходится число слов или аятов (аят 3)')
})
