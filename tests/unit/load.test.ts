import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {expect, test} from 'vitest'
import {approve} from '@/content/approve'
import {loadContent} from '@/content/load'
import {contentHash} from '@/content/review'
import {card, contentDir, guide, lesson} from './fixtures'

const mark = <T extends object>(x: T) => ({...x, review: {by: 'Имам', date: '2027-01-10', hash: contentHash(x)}})
const svg = '<svg/>'
const sha = createHash('sha256').update(svg).digest('hex')
const pose = (sex: string, ok: boolean) => ({id: `pose-takbir-${sex}`, kind: 'art', file: `art/pose-takbir-${sex}.svg`, review: ok ? {by: 'Имам', date: '2027-01-10', hash: sha} : null})
const poses = {'art/pose-takbir-male.svg': svg, 'art/pose-takbir-female.svg': svg}

test('черновик виден в закрытом показе и не попадает в открытый сайт', () => {
  const root = contentDir({'lessons/purity/02.json': lesson()})
  expect(loadContent('preview', root).lessons).toMatchObject([{id: 'purity-02', approved: false}])
  expect(loadContent('public', root).lessons).toEqual([])
  expect(loadContent('public', root).skipped).toContain('purity-02')
})
test('проверенный урок попадает в открытый сайт', () => {
  const root = contentDir({'lessons/purity/02.json': mark(lesson())})
  expect(loadContent('public', root).lessons).toMatchObject([{id: 'purity-02', approved: true}])
})
test('проверенный урок с непроверенным рисунком в открытый сайт не попадает', () => {
  const l = {...lesson(), cards: [{...card(1), assetId: 'pose-takbir-male'}, card(2), card(3), card(4)]}
  const files = (ok: boolean) => ({...poses, 'assets.json': [pose('male', ok)], 'lessons/purity/02.json': mark(l)})
  expect(loadContent('public', contentDir(files(false))).lessons).toEqual([])
  expect(loadContent('public', contentDir(files(true))).lessons).toHaveLength(1)
})
test('намаз ждёт проверки рисунков всех своих поз для обоих вариантов', () => {
  const files = (f: boolean) => ({...poses, 'assets.json': [pose('male', true), pose('female', f)], 'prayers/fajr.json': mark(guide())})
  expect(loadContent('public', contentDir(files(false))).skipped).toContain('fajr')
  expect(loadContent('public', contentDir(files(true))).guides).toHaveLength(1)
})
test('правка файла рисунка снимает его отметку', () => {
  const root = contentDir({...poses, 'art/pose-takbir-male.svg': '<svg><g/></svg>', 'assets.json': [pose('male', true)]})
  expect(loadContent('preview', root).assets).toMatchObject([{id: 'pose-takbir-male', approved: false}])
})
test('ссылка на неизвестную книгу или рисунок это ошибка', () => {
  const book = {...lesson(), cards: [{...card(1), sources: [{kind: 'book', bookId: 'нет', page: '1'}]}, card(2), card(3), card(4)]}
  expect(() => loadContent('preview', contentDir({'lessons/purity/02.json': book}))).toThrow(/нет/)
  const art = {...lesson(), cards: [{...card(1), assetId: 'нет-рисунка'}, card(2), card(3), card(4)]}
  expect(() => loadContent('preview', contentDir({'lessons/purity/02.json': art}))).toThrow(/нет-рисунка/)
})
test('книга, которую имам ещё не назвал, не пускает урок в открытый сайт', () => {
  const l = {...lesson(), cards: [{...card(1), sources: [{kind: 'book', bookId: 'todo-imam', page: '?'}]}, card(2), card(3), card(4)]}
  const root = contentDir({'books.json': [{id: 'todo-imam', title: 'Книга, которую назовёт имам', status: 'awaiting'}], 'lessons/purity/02.json': mark(l)})
  expect(loadContent('preview', root).lessons).toHaveLength(1)
  expect(loadContent('public', root).lessons).toEqual([])
})
test('два урока с одним номером это ошибка', () => {
  expect(() => loadContent('preview', contentDir({'lessons/purity/02.json': lesson(), 'lessons/purity/03.json': lesson()}))).toThrow(/purity-02/)
})
test('уроки идут по порядку ступеней и номеров', () => {
  const root = contentDir({'lessons/a.json': {...lesson(), id: 'prayer-01', stage: 'prayer', order: 1}, 'lessons/b.json': {...lesson(), id: 'purity-10', order: 10}, 'lessons/c.json': lesson()})
  expect(loadContent('preview', root).lessons.map(l => l.id)).toEqual(['purity-02', 'purity-10', 'prayer-01'])
})
test('рисунок отдаётся вместе с содержимым, чтобы вставить его в страницу', () => {
  const root = contentDir({...poses, 'assets.json': [pose('male', true)]})
  expect(loadContent('preview', root).art).toEqual({'pose-takbir-male': svg})
})
test('пока рисунки намаза не проверены, имя имама над ним не стоит', () => {
  const files = (ok: boolean) => ({...poses, 'assets.json': [pose('male', ok), pose('female', true)], 'prayers/fajr.json': mark(guide())})
  expect(loadContent('preview', contentDir(files(false))).guides).toMatchObject([{approved: false}])
  expect(loadContent('preview', contentDir(files(true))).guides).toMatchObject([{approved: true}])
})
test('правка названия книги снимает отметку с текстов, которые на неё ссылаются', () => {
  const l = {...lesson(), cards: [{...card(1), sources: [{kind: 'book', bookId: 'b', page: '7'}]}, card(2), card(3), card(4)]}
  const root = contentDir({'books.json': [{id: 'b', title: 'Книга', status: 'approved'}, {id: 'c', title: 'Другая', status: 'approved'}], 'lessons/purity/02.json': l})
  approve(root, 'purity-02', 'Имам', '2027-01-10')
  expect(loadContent('public', root).lessons).toHaveLength(1)
  writeFileSync(join(root, 'books.json'), JSON.stringify([{id: 'b', title: 'Книга', status: 'approved'}, {id: 'c', title: 'Другая, 2-е издание', status: 'approved'}]))
  expect(loadContent('public', root).lessons, 'чужая книга ни при чём').toHaveLength(1)
  writeFileSync(join(root, 'books.json'), JSON.stringify([{id: 'b', title: 'Совсем другая книга', status: 'approved'}]))
  expect(loadContent('public', root).lessons).toEqual([])
})
test('урок с позой ждёт проверки обоих рисунков этой позы', () => {
  const l = {...lesson(), cards: [{...card(1), pose: 'takbir'}, card(2), card(3), card(4)]}
  const files = (f: boolean) => ({...poses, 'assets.json': [pose('male', true), pose('female', f)], 'lessons/purity/02.json': mark(l)})
  expect(loadContent('public', contentDir(files(false))).skipped).toContain('purity-02')
  expect(loadContent('public', contentDir(files(true))).lessons).toHaveLength(1)
})
