// @vitest-environment jsdom
import {cleanup, render, screen} from '@testing-library/react'
import {afterEach, beforeEach, expect, test, vi} from 'vitest'
import type {Lesson} from '@/content/schema'
import {emptyProgress, updateProgress} from '@/progress/store'
import {LessonPlayer} from '@/ui/LessonPlayer'
import {card, lesson} from './fixtures'

// здесь нет экрана, объёмная фигура не запускается и остаётся рисунок
vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
beforeEach(() => updateProgress(() => emptyProgress))
afterEach(cleanup)
const show = (extra: object) => render(<LessonPlayer lesson={{...lesson(), cards: [{...card(1), ...extra}, card(2), card(3), card(4)], approved: false} as Lesson & {approved: boolean}} books={[]} art={{hands: '<svg id="hands"></svg>', 'pose-ruku-male': '<svg id="m"></svg>', 'pose-ruku-female': '<svg id="f"></svg>'}} />)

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
test('поза показана для мужчин и женщин, а после выбора одна', () => {
  show({pose: 'ruku'})
  expect(screen.getAllByRole('img').map(i => i.querySelector('svg')!.id)).toEqual(['m', 'f'])
  cleanup()
  updateProgress(p => ({...p, sex: 'female'}))
  show({pose: 'ruku'})
  expect(screen.getAllByRole('img').map(i => i.querySelector('svg')!.id)).toEqual(['f'])
})
test('у позы без текста с различиями тоже есть выбор', () => {
  show({pose: 'ruku'})
  expect(screen.queryByRole('group', {name: 'Показывать'})).not.toBeNull()
})
test('аят стоит на арабском с переводом, номером и указанием переводчика', () => {
  show({ayah: {sura: 74, aya: '4', arabic: 'وَثِيَابَكَ', translation: '4. И свои одежды очищай!'}})
  expect(screen.getByText('وَثِيَابَكَ')).toMatchObject({lang: 'ar', dir: 'rtl'})
  expect(screen.queryByText('4. И свои одежды очищай!')).not.toBeNull()
  expect(screen.queryByText(/Коран, 74:4/)).not.toBeNull()
  expect(screen.queryByRole('link', {name: /QuranEnc\.com, Абу Адель/})).not.toBeNull()
})
