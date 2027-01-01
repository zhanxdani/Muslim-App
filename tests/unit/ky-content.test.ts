import {cpSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {expect, test} from 'vitest'
import {approve} from '@/content/approve'
import {loadContent} from '@/content/load'
import {loadQuran} from '@/content/quran'
import {quranErrors} from '@/dua/ayat'

const ru = loadContent('preview'), ky = loadContent('preview', undefined, 'ky'), quran = loadQuran('preview', undefined, 'ky')!
type Content = typeof ru
/** Копия содержания, в которой имам уже назвал все книги: иначе отметку поставить нельзя. */
const copy = () => {
  const root = mkdtempSync(join(tmpdir(), 'put-')), books = join(root, 'books.json')
  cpSync('content', root, {recursive: true})
  writeFileSync(books, readFileSync(books, 'utf8').replaceAll('"awaiting"', '"approved"'))
  return root
}
const all = (c: Content) => [...c.lessons, ...c.tests, ...c.guides, ...c.articles, ...c.answers, ...c.duas, c.zakat!]
/** То, что не переводят: номера, источники, рисунки, арабский текст и произношение. */
const FIXED = new Set(['id', 'sources', 'stage', 'group', 'madhhab', 'assetId', 'audioId', 'pose', 'arabic', 'translit', 'aya', 'verdict', 'schools', 'lessons', 'see', 'collection', 'number', 'quote', 'url'])
/** Устройство текста без слов: в переводе оно обязано остаться тем же, до числа вариантов ответа и пунктов. */
const frame = (x: unknown): unknown =>
  Array.isArray(x) ? x.map(frame)
  : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => !['review', 'approved', 'lang', 'also'].includes(k)).map(([k, v]) => [k, FIXED.has(k) ? v : frame(v)]))
  : typeof x === 'string' ? 'слова' : x
/** Все слова для человека, по порядку. */
const said = (x: unknown): string[] =>
  Array.isArray(x) ? x.flatMap(said)
  : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => (FIXED.has(k) || ['review', 'lang', 'also'].includes(k) ? [] : said(v)))
  : typeof x === 'string' ? [x] : []

test('у каждого текста есть кыргызский перевод с теми же источниками, ответами и арабскими словами', () => {
  for (const kind of ['lessons', 'tests', 'guides', 'articles', 'answers', 'duas'] as const) expect(ky[kind].map(x => x.id), kind).toEqual(ru[kind].map(x => x.id))
  const theirs = all(ru)
  all(ky).forEach((x, i) => {
    if ('lang' in x) expect(x.lang, x.id).toBe('ky')
    expect(frame(x), x.id).toEqual(frame(theirs[i]))
  })
  expect(ky.entries.every(e => e.file.startsWith('ky/'))).toBe(true)
})
test('кыргызский текст действительно кыргызский: русских строк в нём не осталось', () => {
  const theirs = new Set(all(ru).flatMap(said).filter(s => s.length > 15)), ours = all(ky).flatMap(said)
  // арабские слова записаны одинаково, и эти три слова тоже: «душ, ванна, бассейн»
  const same = ['Ихдинас-сыраатал-мустакыим', 'Субхаана рабби', 'Субханаллахи ва бихамдихи', 'Ля хауля ва ля куввата', 'Душ, ванна, бассейн']
  expect(ours.filter(s => theirs.has(s) && !same.some(x => s.replace('«', '').startsWith(x)))).toEqual([])
  expect(ours.filter(s => /[a-z]/i.test(s))).toEqual([])
  // русские буквы ь, щ, ё, ы в переводе бывают, а русских предлогов и союзов не бывает
  expect(ours.filter(s => /(^|[\s«(])(и|что|или|это|если|для|его|при)(?=[\s,.:»])/i.test(s))).toEqual([])
  expect(ours.filter(s => s.length > 40 && !/[ңөүҢӨҮ]/.test(s)).length).toBeLessThan(ours.length * 0.1)
})
test('по-кыргызски ищут и кыргызскими словами, и русскими', () => {
  for (const kind of ['articles', 'answers', 'duas'] as const) ky[kind].forEach((x, i) => {
    const theirs = ru[kind][i]!.also ?? [], ours = x.also ?? []
    for (const w of theirs) expect(ours, x.id).toContain(w)
    if (theirs.length) expect(ours.length, x.id).toBeGreaterThan(0)
    expect(new Set(ours).size, x.id).toBe(ours.length)
  })
})
test('аят в кыргызских уроках и статьях: слова перевода Хакимова без изменений', () => {
  let seen = 0
  for (const {id, ayah} of [...ky.lessons.flatMap(l => l.cards.map(c => ({id: l.id, ayah: c.ayah}))), ...ky.articles.map(a => ({id: a.id, ayah: a.proof.ayah}))]) {
    if (!ayah) continue
    const [a, b = a] = ayah.aya.split('-').map(Number)
    const own = quran.packs.get(quran.suras[ayah.sura - 1]!.pack)![ayah.sura]!.slice(a! - 1, b), notes = own.map(x => x[2].trim()).filter(Boolean)
    expect(ayah.translation, `${id} ${ayah.sura}:${ayah.aya}`).toBe([own.map(x => x[1]).join('\n'), ...(notes.length ? [notes.join('\n')] : [])].join('\n\n').trim())
    seen++
  }
  expect(seen).toBeGreaterThan(45)
})
test('дуа и шаги намаза из Корана: слова перевода Хакимова', () => {
  const taken = ky.duas.filter(d => d.sources.some(s => s.kind === 'quran'))
  expect(taken.length).toBeGreaterThan(10)
  expect(taken.flatMap(d => quranErrors(d, quran))).toEqual([])
  for (const d of ky.duas) expect(d.translation, d.id).not.toMatch(/\[\d/)
  const fatiha = ky.guides[0]!.steps.find(s => s.sources.some(x => x.kind === 'quran' && x.sura === 1 && x.aya === '2-7'))!
  expect(fatiha.translation).toContain(quran.packs.get(quran.suras[0]!.pack)![1]![3]![1])
})
test('у перевода своя отметка имама: отметка русского текста его не открывает, правка одной буквы отметку снимает', () => {
  const root = copy(), open = (id: string, lang: 'ru' | 'ky') => loadContent('preview', root, lang).entries.find(e => e.id === id)!.approved
  const both = (id: string) => [open(id, 'ru'), open(id, 'ky')]
  expect(approve(root, 'intro-01', 'Имам', '2027-01-10')).toBe('lessons/intro/01-what-is-islam.json')
  expect(both('intro-01')).toEqual([true, false])
  expect(approve(root, 'ky:intro-01', 'Имам', '2027-01-11')).toBe('ky/lessons/intro/01-what-is-islam.json')
  expect(both('intro-01')).toEqual([true, true])
  expect(approve(root, 'ky:test-intro', 'Имам', '2027-01-11')).toBe('ky/tests/intro.json')
  const article = ky.articles[0]!, answer = ky.answers[0]!.id, dua = ky.duas[0]!.id
  approve(root, article.id, 'Имам', '2027-01-10')
  expect(both(article.id)).toEqual([true, false])
  for (const id of [article.id, answer, dua, ky.guides[0]!.id, ky.zakat!.id]) { expect(approve(root, `ky:${id}`, 'Имам', '2027-01-11')).toMatch(/^ky\//); expect(open(id, 'ky'), id).toBe(true) }
  // статья написана по уроку своего языка: правка кыргызского урока снимает отметку кыргызской статьи и не трогает русскую
  const lesson = ky.entries.find(e => e.id === article.lessons[0])!.file, file = join(root, lesson)
  writeFileSync(file, readFileSync(file, 'utf8').replace(/[а-я]{5}/, 'абвгд'))
  expect(both(article.id)).toEqual([true, false])
  const first = join(root, 'ky/lessons/intro/01-what-is-islam.json')
  writeFileSync(first, readFileSync(first, 'utf8').replace(/[а-я]{6}/, 'абвгде'))
  expect(both('intro-01')).toEqual([true, false])
})
test('текст, записанный не на том языке, в сборку не берётся', () => {
  for (const at of ['lessons/intro/01-what-is-islam.json', 'articles/basics/01-islam.json', 'duas/food/01-eda.json']) {
    const root = copy(), file = join(root, 'ky', at)
    writeFileSync(file, readFileSync(file, 'utf8').replace('"lang": "ky"', '"lang": "ru"'))
    expect(() => loadContent('preview', root, 'ky'), at).toThrow(/язык/)
  }
})
