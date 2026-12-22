import {expect, test} from 'vitest'
import {Lesson, PrayerGuide, StageTest} from '@/content/schema'
import {card, guide, lesson, question} from './fixtures'

test('правильный урок и намаз проходят', () => {
  expect(Lesson.parse(lesson()).id).toBe('purity-02')
  expect(PrayerGuide.parse(guide()).rakats).toBe(2)
})
test('карточка без источника не проходит', () => {
  expect(() => Lesson.parse({...lesson(), cards: [{...card(1), sources: []}, card(2), card(3), card(4)]})).toThrow()
})
test('вопрос без источника не проходит', () => {
  expect(() => Lesson.parse({...lesson(), questions: [{...question(1), sources: []}, question(2), question(3)]})).toThrow()
})
test('номер верного ответа вне вариантов не проходит', () => {
  expect(() => Lesson.parse({...lesson(), questions: [{...question(1), answer: 2}, question(2), question(3)]})).toThrow()
})
test('в уроке от 4 до 8 карточек и от 3 до 5 вопросов', () => {
  expect(() => Lesson.parse({...lesson(), cards: [1, 2, 3].map(card)})).toThrow()
  expect(() => Lesson.parse({...lesson(), questions: [1, 2].map(question)})).toThrow()
})
test('в проверке ступени ровно 10 вопросов', () => {
  const t = (n: number) => ({id: 'test-purity', stage: 'purity', questions: Array.from({length: n}, (_, i) => question(i)), review: null})
  expect(StageTest.parse(t(10)).questions).toHaveLength(10)
  expect(() => StageTest.parse(t(9))).toThrow()
})
test('опечатка в названии поля не проходит молча', () => {
  expect(() => Lesson.parse({...lesson(), sorces: []})).toThrow()
})
