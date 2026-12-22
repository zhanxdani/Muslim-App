// @vitest-environment jsdom
import {cleanup, render, screen} from '@testing-library/react'
import {afterEach, beforeEach, expect, test} from 'vitest'
import type {Lesson} from '@/content/schema'
import {emptyProgress, updateProgress} from '@/progress/store'
import {LessonPlayer} from '@/ui/LessonPlayer'
import {card, lesson} from './fixtures'

beforeEach(() => updateProgress(() => emptyProgress))
afterEach(cleanup)
const show = (extra: object) => render(<LessonPlayer lesson={{...lesson(), cards: [{...card(1), ...extra}, card(2), card(3), card(4)], approved: false} as Lesson & {approved: boolean}} books={[]} art={{hands: '<svg id="hands"></svg>'}} />)

test('рисунок карточки виден и подписан', () => {
  show({assetId: 'hands'})
  expect(screen.getByRole('img', {name: 'Карточка 1'}).querySelector('#hands')).not.toBeNull()
})
test('различия видны оба, пока человек не выбрал, потом один', () => {
  show({bySex: {male: 'Мужской текст', female: 'Женский текст'}})
  expect(screen.queryByText(/Мужской текст/)).not.toBeNull()
  expect(screen.queryByText(/Женский текст/)).not.toBeNull()
  cleanup()
  updateProgress(p => ({...p, sex: 'female'}))
  show({bySex: {male: 'Мужской текст', female: 'Женский текст'}})
  expect(screen.queryByText(/Мужской текст/)).toBeNull()
  expect(screen.queryByText(/Женский текст/)).not.toBeNull()
})
