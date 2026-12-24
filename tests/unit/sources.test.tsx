// @vitest-environment jsdom
import {cleanup, render, screen} from '@testing-library/react'
import {afterEach, expect, test} from 'vitest'
import type {Book} from '@/content/schema'
import {Sources} from '@/ui/Sources'

afterEach(cleanup)
const book = (extra: object = {}): Book => ({id: 'nur', title: 'Нур аль-идах', status: 'awaiting', ...extra})

test('страница книги видна и до ответа имама', () => {
  render(<Sources items={[{kind: 'book', bookId: 'nur', page: '20'}]} books={[book()]} />)
  expect(screen.getByRole('listitem').textContent).toBe('Нур аль-идах, с. 20')
})
test('книга из открытого доступа открывается по ссылке', () => {
  render(<Sources items={[{kind: 'book', bookId: 'nur', page: '20'}]} books={[book({url: 'https://shamela.ws/book/12117'})]} />)
  expect(screen.getByRole('link', {name: 'Нур аль-идах, с. 20'}).getAttribute('href')).toBe('https://shamela.ws/book/12117')
})
test('две цитаты с одной страницы дают одну строку', () => {
  render(<Sources items={[{kind: 'book', bookId: 'nur', page: '20', quote: 'غسل الوجه'}, {kind: 'book', bookId: 'nur', page: '20', quote: 'مسح ربع رأسه'}]} books={[book()]} />)
  expect(screen.getAllByRole('listitem')).toHaveLength(1)
})
test('страницы одной книги и номера одного сборника стоят в одной строке, по порядку', () => {
  const page = (page: string) => ({kind: 'book', bookId: 'nur', page}) as const, hadith = (number: string) => ({kind: 'hadith', collection: 'Сахих Муслим', number}) as const
  render(<Sources items={[page('62'), hadith('772'), {kind: 'quran', sura: 5, aya: '6'}, page('9'), page('2/14'), page('62'), page('1/165'), hadith('482'), {kind: 'quran', sura: 5, aya: '3'}]} books={[book()]} />)
  expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual(['Коран, 5:3', 'Коран, 5:6', 'Сахих Муслим, № 482, 772', 'Нур аль-идах, с. 9, 62, 1/165, 2/14'])
})
test('аят, который уже входит в названный отрывок, второй раз не пишется', () => {
  const quran = (sura: number, aya: string) => ({kind: 'quran', sura, aya}) as const
  render(<Sources items={[quran(5, '6'), quran(1, '1-7'), quran(1, '5'), quran(1, '1-4'), quran(1, '1-7'), quran(1, '6-8')]} books={[]} />)
  expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual(['Коран, 1:1-7', 'Коран, 1:6-8', 'Коран, 5:6'])
})
