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
