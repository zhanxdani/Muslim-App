import {expect, test} from 'vitest'
import {plain} from '@/content/plain'

test('цитаты для имама убираются на любой глубине, остальное не меняется', () => {
  const book = {kind: 'book', bookId: 'nur', page: '19', quote: 'ويكره'}
  const lesson = {id: 'x', cards: [{id: 'c1', body: 'Текст', sources: [book, {kind: 'quran', surah: 2, ayahs: '144'}]}], questions: [{options: ['а', 'б'], answer: 1, sources: [book]}], quote: 'слово, а не источник'}
  expect(plain(lesson)).toEqual({...lesson, cards: [{...lesson.cards[0]!, sources: [{kind: 'book', bookId: 'nur', page: '19'}, {kind: 'quran', surah: 2, ayahs: '144'}]}], questions: [{options: ['а', 'б'], answer: 1, sources: [{kind: 'book', bookId: 'nur', page: '19'}]}]})
  expect(lesson.cards[0]!.sources[0]).toBe(book)
  expect('quote' in plain(book)).toBe(false)
})
