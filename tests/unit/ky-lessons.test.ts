import {cpSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {expect, test} from 'vitest'
import {approve} from '@/content/approve'
import {loadContent} from '@/content/load'
import {loadQuran} from '@/content/quran'

const ru = loadContent('preview'), ky = loadContent('preview', undefined, 'ky')
/** Копия содержания, в которой имам уже назвал все книги: иначе отметку поставить нельзя. */
const copy = () => {
  const root = mkdtempSync(join(tmpdir(), 'put-')), books = join(root, 'books.json')
  cpSync('content', root, {recursive: true})
  writeFileSync(books, readFileSync(books, 'utf8').replaceAll('"awaiting"', '"approved"'))
  return root
}
/** Всё, что не читает человек: номера, верные ответы, источники, рисунки. В переводе оно обязано остаться тем же. */
const frame = (x: unknown): unknown =>
  Array.isArray(x) ? x.map(frame)
  : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => !['review', 'approved', 'lang', 'title', 'body', 'why', 'bySex', 'prompt', 'options', 'explain', 'translation'].includes(k)).map(([k, v]) => [k, frame(v)]))
  : x

test('у каждого урока и каждой проверки есть кыргызский перевод с теми же источниками и ответами', () => {
  expect(ky.lessons.map(l => l.id)).toEqual(ru.lessons.map(l => l.id))
  expect(ky.tests.map(x => x.id)).toEqual(ru.tests.map(x => x.id))
  ky.lessons.forEach((l, i) => {
    expect(l.lang).toBe('ky')
    expect(frame(l), l.id).toEqual(frame(ru.lessons[i]))
    l.questions.forEach((q, j) => expect(q.options, `${l.id} ${q.id}`).toHaveLength(ru.lessons[i]!.questions[j]!.options.length))
    l.cards.forEach((c, j) => expect(!!c.bySex, `${l.id} ${c.id}`).toBe(!!ru.lessons[i]!.cards[j]!.bySex))
  })
  ky.tests.forEach((x, i) => {
    expect(frame(x), x.id).toEqual(frame(ru.tests[i]))
    x.questions.forEach((q, j) => expect(q.options, `${x.id} ${q.id}`).toHaveLength(ru.tests[i]!.questions[j]!.options.length))
  })
})
test('кыргызский текст действительно кыргызский: русских строк в нём не осталось', () => {
  const said = (x: {title?: string; cards?: {title: string; body: string}[]; questions: {prompt: string; explain: string}[]}) => [x.title ?? '', ...(x.cards ?? []).flatMap(c => [c.title, c.body]), ...x.questions.flatMap(q => [q.prompt, q.explain])]
  const theirs = new Set([...ru.lessons, ...ru.tests].flatMap(said).filter(s => s.length > 25))
  const ours = [...ky.lessons, ...ky.tests].flatMap(said)
  // одна карточка целиком состоит из произношения аятов: её и не переводят
  expect(ours.filter(s => theirs.has(s))).toEqual([ru.lessons.find(l => l.id === 'prayer-05')!.cards[3]!.body])
  expect(ours.filter(s => /[ңөүҢӨҮ]/.test(s)).length).toBeGreaterThan(ours.length * 0.5)
})
test('аят в кыргызском уроке: слова перевода Хакимова без изменений', () => {
  const quran = loadQuran('preview', undefined, 'ky')!
  let seen = 0
  for (const l of ky.lessons) for (const {ayah} of l.cards) {
    if (!ayah) continue
    const [a, b = a] = ayah.aya.split('-').map(Number)
    const own = quran.packs.get(quran.suras[ayah.sura - 1]!.pack)![ayah.sura]!.slice(a! - 1, b), notes = own.map(x => x[2].trim()).filter(Boolean)
    expect(ayah.translation, `${l.id} ${ayah.sura}:${ayah.aya}`).toBe([own.map(x => x[1]).join('\n'), ...(notes.length ? [notes.join('\n')] : [])].join('\n\n').trim())
    seen++
  }
  expect(seen).toBeGreaterThan(20)
})
test('статьи в кыргызской сборке те же, и их отметка считается по русским урокам', () => {
  expect(ky.articles.map(a => a.id)).toEqual(ru.articles.map(a => a.id))
  expect(ky.guides.map(g => g.title)).toEqual(ru.guides.map(g => g.title))
  const root = copy(), id = ru.articles.find(a => a.lessons.length)!.id
  approve(root, id, 'Имам', '2027-01-10')
  const mark = (lang: 'ru' | 'ky') => loadContent('preview', root, lang).entries.find(e => e.id === id)!.approved
  expect([mark('ru'), mark('ky')]).toEqual([true, true])
})
test('у перевода своя отметка имама: отметка русского урока его не открывает, правка одной буквы отметку снимает', () => {
  const root = copy(), open = (lang: 'ru' | 'ky') => loadContent('preview', root, lang).entries.find(e => e.id === 'intro-01')!.approved
  expect(approve(root, 'intro-01', 'Имам', '2027-01-10')).toBe('lessons/intro/01-what-is-islam.json')
  expect([open('ru'), open('ky')]).toEqual([true, false])
  expect(approve(root, 'ky:intro-01', 'Имам', '2027-01-11')).toBe('ky/lessons/intro/01-what-is-islam.json')
  expect([open('ru'), open('ky')]).toEqual([true, true])
  expect(approve(root, 'ky:test-intro', 'Имам', '2027-01-11')).toBe('ky/tests/intro.json')
  const file = join(root, 'ky/lessons/intro/01-what-is-islam.json')
  writeFileSync(file, readFileSync(file, 'utf8').replace(/[а-я]{5}/, 'абвгд'))
  expect([open('ru'), open('ky')]).toEqual([true, false])
  expect(() => approve(root, 'ky:omovenie', 'Имам', '2027-01-11')).toThrow(/ky:omovenie/)
})
test('урок, записанный не на том языке, в сборку не берётся', () => {
  const root = copy(), file = join(root, 'ky/lessons/intro/01-what-is-islam.json')
  writeFileSync(file, readFileSync(file, 'utf8').replace('"lang": "ky"', '"lang": "ru"'))
  expect(() => loadContent('preview', root, 'ky')).toThrow(/язык/)
})
