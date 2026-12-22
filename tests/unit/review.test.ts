import {expect, test} from 'vitest'
import {contentHash, isApproved} from '@/content/review'
import {lesson} from './fixtures'

const approved = () => {
  const {review: _, ...l} = lesson()
  return {...l, review: {by: 'Имам', date: '2027-01-10', hash: contentHash(l)}}
}
test('без отметки урок не проверен', () => expect(isApproved({...lesson(), review: null})).toBe(false))
test('с отметкой урок проверен', () => expect(isApproved(approved())).toBe(true))
test('любая правка снимает отметку', () => {
  expect(isApproved({...approved(), title: 'Урок.'})).toBe(false)
  const a = approved()
  a.cards[2]!.body = 'Другой текст'
  expect(isApproved(a)).toBe(false)
})
test('порядок полей не важен, порядок карточек важен', () => {
  expect(contentHash({b: 1, a: {d: 2, c: 3}})).toBe(contentHash({a: {c: 3, d: 2}, b: 1}))
  expect(contentHash({a: [1, 2]})).not.toBe(contentHash({a: [2, 1]}))
})
