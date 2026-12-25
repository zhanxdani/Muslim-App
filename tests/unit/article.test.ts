import {readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {expect, test} from 'vitest'
import {approve} from '@/content/approve'
import {loadContent} from '@/content/load'
import {Article, articleSources} from '@/content/schema'
import {article, contentDir, lesson} from './fixtures'

const says = [{schools: ['hanafi'], text: 'Так'}, {schools: ['shafii', 'hanbali'], text: 'Иначе'}]
const view = (extra: object = {}) => ({topic: 'Намерение', says, sources: [{kind: 'book', bookId: 'b', page: '1/15', quote: 'النية'}], ...extra})
const files = (a: object = article()) => ({'books.json': [{id: 'b', title: 'Книга', status: 'approved'}], 'lessons/purity/02.json': lesson(), 'articles/omovenie.json': a})

test('статья из пяти частей проходит, мнения других мазхабов нужны не всегда', () => {
  expect(Article.parse(article()).id).toBe('omovenie')
  expect(Article.parse({...article(), others: [view()]}).others).toHaveLength(1)
})
test('к доказательству можно добавить пояснение простыми словами', () => {
  const proof = {hadith: {text: 'Слова', collection: 'Сахих Муслим', number: '223', quote: 'الطهور'}, note: 'Простыми словами'}
  expect(Article.parse({...article(), proof}).proof.note).toBe('Простыми словами')
})
test('без доказательства, без источника у части или без урока статьи нет', () => {
  expect(() => Article.parse({...article(), proof: {}})).toThrow()
  expect(() => Article.parse({...article(), why: {...article().why, sources: []}})).toThrow()
  expect(() => Article.parse({...article(), lessons: []})).toThrow()
})
test('мнения: первым стоит ханафитский мазхаб, и ни один мазхаб не назван дважды', () => {
  expect(() => Article.parse({...article(), others: [view({says: [...says].reverse()})]})).toThrow()
  expect(() => Article.parse({...article(), others: [view({says: [...says, {schools: ['shafii'], text: 'Ещё'}]})]})).toThrow()
})
test('адрес статьи пишется латиницей: его открывают поисковики', () => {
  expect(() => Article.parse({...article(), id: 'омовение'})).toThrow()
})
test('источники статьи собираются со всех частей, вместе с доказательством и мнениями', () => {
  const a = Article.parse({...article(), proof: {hadith: {text: 'Слова', collection: 'Сахих Муслим', number: '223', quote: 'الطهور'}}, others: [view()]})
  expect(articleSources(a).map(s => s.kind)).toEqual(['hadith', 'quran', 'quran', 'quran', 'book'])
})
test('черновик статьи виден только в закрытом показе', () => {
  const root = contentDir(files())
  expect(loadContent('preview', root).articles).toMatchObject([{id: 'omovenie', approved: false}])
  expect(loadContent('public', root).articles).toEqual([])
  expect(loadContent('public', root).skipped).toContain('omovenie')
})
test('правка урока отправляет связанную статью на перепроверку', () => {
  const root = contentDir(files())
  approve(root, 'omovenie', 'Имам', '2027-01-10')
  expect(loadContent('public', root).articles, 'отметка урока статье не нужна').toMatchObject([{review: {by: 'Имам'}}])
  approve(root, 'purity-02', 'Имам', '2027-01-10')
  expect(loadContent('public', root).articles, 'отметка урока ничего не меняет в его тексте').toHaveLength(1)
  const file = join(root, 'lessons/purity/02.json')
  writeFileSync(file, JSON.stringify({...JSON.parse(readFileSync(file, 'utf8')), title: 'Урок исправлен'}))
  expect(loadContent('public', root).articles).toEqual([])
})
test('книга, которую имам не назвал, держит и статью', () => {
  const root = contentDir({...files({...article(), others: [view()]}), 'books.json': [{id: 'b', title: 'Книга', status: 'awaiting'}]})
  expect(() => approve(root, 'omovenie', 'Имам', '2027-01-10')).toThrow(/книг/)
})
test('ссылка на урок или статью, которых нет, это ошибка', () => {
  expect(() => loadContent('preview', contentDir(files({...article(), lessons: ['purity-99']})))).toThrow(/purity-99/)
  expect(() => loadContent('preview', contentDir(files({...article(), see: ['net']})))).toThrow(/net/)
  expect(() => loadContent('preview', contentDir(files({...article(), see: ['omovenie']})))).toThrow(/omovenie/)
})
test('статьи идут по порядку разделов и номеров', () => {
  const root = contentDir({...files(), 'articles/a.json': {...article(), id: 'namaz', group: 'prayer'}, 'articles/b.json': {...article(), id: 'islam', group: 'basics', order: 2}, 'articles/c.json': {...article(), id: 'allah', group: 'basics'}})
  expect(loadContent('preview', root).articles.map(a => a.id)).toEqual(['allah', 'islam', 'omovenie', 'namaz'])
})
test('номер статьи не совпадает с другим текстом, рисунком или Кораном: отметка ставится по номеру', () => {
  const art = {'art/a.svg': '<svg/>', 'assets.json': [{id: 'qibla', kind: 'art', file: 'art/a.svg', review: null}]}
  expect(() => loadContent('preview', contentDir({...files({...article(), id: 'qibla'}), ...art}))).toThrow(/qibla/)
  expect(() => loadContent('preview', contentDir(files({...article(), id: 'koran'})))).toThrow(/koran/)
  expect(() => loadContent('preview', contentDir(files({...article(), id: 'purity-02'})))).toThrow(/purity-02/)
})

test('в настоящих статьях почти везде есть рисунок: без него только статья об Исе, пророков не рисуем', () => {
  const {articles} = loadContent('preview')
  const bare = articles.filter(a => ![a.what, a.how, a.why].some(p => p.assetId || p.pose)).map(a => a.id)
  expect(bare.sort()).toEqual(['dzhuma', 'isa'])
})
