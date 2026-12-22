import {expect, test} from 'vitest'
import {approve} from '@/content/approve'
import {loadContent} from '@/content/load'
import {card, contentDir, lesson} from './fixtures'

const one = {'lessons/purity/02.json': lesson()}
test('после отметки урок попадает в открытый сайт, и в нём видны имя и дата', () => {
  const root = contentDir(one)
  approve(root, 'purity-02', 'Имам', '2027-01-10')
  expect(loadContent('public', root).lessons).toMatchObject([{id: 'purity-02', review: {by: 'Имам', date: '2027-01-10'}}])
})
test('рисунок получает отметку по своему файлу', () => {
  const root = contentDir({'art/a.svg': '<svg/>', 'assets.json': [{id: 'a', kind: 'art', file: 'art/a.svg', review: null}]})
  approve(root, 'a', 'Имам', '2027-01-10')
  expect(loadContent('public', root).assets).toMatchObject([{id: 'a', approved: true}])
})
test('неизвестный номер и неверная дата это ошибка, файл не меняется', () => {
  const root = contentDir(one)
  expect(() => approve(root, 'purity-99', 'Имам', '2027-01-10')).toThrow(/purity-99/)
  expect(() => approve(root, 'purity-02', 'Имам', '10.01.2027')).toThrow()
  expect(() => approve(root, 'purity-02', '', '2027-01-10')).toThrow()
  expect(loadContent('preview', root).lessons).toMatchObject([{review: null}])
})
test('урок с книгой, которую имам не назвал, отметить нельзя', () => {
  const l = {...lesson(), cards: [{...card(1), sources: [{kind: 'book', bookId: 'todo-imam', page: '?'}]}, card(2), card(3), card(4)]}
  const root = contentDir({'books.json': [{id: 'todo-imam', title: 'Книга', status: 'awaiting'}], 'lessons/purity/02.json': l})
  expect(() => approve(root, 'purity-02', 'Имам', '2027-01-10')).toThrow(/книг/)
})
test('пробел в конце текста не делает отметку недействительной', () => {
  const root = contentDir({'lessons/purity/02.json': {...lesson(), title: 'Урок '}})
  approve(root, 'purity-02', 'Имам', '2027-01-10')
  expect(loadContent('public', root).lessons).toHaveLength(1)
})
