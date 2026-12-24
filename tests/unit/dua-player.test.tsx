// @vitest-environment jsdom
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react'
import {afterEach, beforeEach, expect, test, vi} from 'vitest'
import {Dua} from '@/content/schema'
import {shelf} from '@/dua/shelves'
import {BeadsPlayer} from '@/ui/BeadsPlayer'
import {DuaPlayer} from '@/ui/DuaPlayer'
import {dua} from './fixtures'

const own = (id: string, order: number, more = {}, place = {}) => ({...Dua.parse({...dua(), id, title: id, sources: [{kind: 'hadith', collection: 'Сунан Абу Дауда', number: '1'}], places: [{group: 'after', order, ...place}], ...more}), approved: false})
const ALL = [own('dua-a', 1), own('dua-b', 2, {arabic: 'اللَّهُ أَكْبَرُ', translit: 'Аллааху акбар', translation: 'Аллах превыше всего'}, {repeat: 3}), own('dua-c', 3)]
const show = () => render(<DuaPlayer group="after" rows={shelf(ALL, 'after')} books={[]} />)
const title = () => screen.getByRole('heading', {level: 2}).textContent, main = () => screen.getByTestId('main')
const press = (el = main()) => fireEvent.click(el, {detail: 1})
beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('scrollTo', () => {}); localStorage.clear(); history.replaceState(null, '', '/dua/after/') })
afterEach(() => { cleanup(); vi.useRealTimers() })

test('слова идут по одному, в конце кнопка возвращает к полкам', () => {
  show()
  expect(title()).toBe('dua-a')
  expect(screen.queryByRole('button', {name: 'Назад'})).toHaveProperty('disabled', true)
  press()
  expect(title()).toBe('dua-b')
  fireEvent.click(screen.getByRole('button', {name: 'Дальше без счёта'}))
  expect(title()).toBe('dua-c')
  expect(main()).toMatchObject({tagName: 'A'})
  expect(main().getAttribute('href')).toMatch(/^\/dua\/?$/)
  fireEvent.click(screen.getByRole('button', {name: 'Назад'}))
  expect(title()).toBe('dua-b')
})
test('ссылка с решёткой открывает нужное дуа', () => {
  history.replaceState(null, '', '/dua/after/#dua-c')
  show()
  expect(title()).toBe('dua-c')
})
test('кнопка считает повторы, лишнее касание после последнего не пролистывает', () => {
  show(); press()
  expect(main().textContent).toBe('Считать до 3')
  press()
  expect(main().textContent).toBe('1 из 3')
  fireEvent.click(screen.getByTestId('beads'))
  press()
  expect(main().textContent).toBe('Дальше')
  expect(screen.getByRole('status').textContent).toBe('3 из 3')
  press()
  expect(title()).toBe('dua-b')
  act(() => { vi.advanceTimersByTime(900) })
  press()
  expect(title()).toBe('dua-c')
})
test('счёт нигде не хранится и опыта за него нет', () => {
  show(); press(); press(); press(); press()
  expect(localStorage.length).toBe(0)
})
test('строка произношения стоит под своей арабской строкой', () => {
  render(<DuaPlayer group="after" rows={shelf([own('dua-x', 1, {arabic: 'اللَّهُمَّ\nبَارِكْ', translit: 'Аллаахумма\nбаарик', translation: 'О Аллах\nблагослови'})], 'after')} books={[]} />)
  expect([...document.querySelectorAll('.verse')].map(v => v.textContent)).toEqual(['اللَّهُمَّАллаахумма', 'بَارِكْбаарик'])
})
test('чётки: круги по 33, слова можно сменить, счёт можно начать сначала', () => {
  render(<BeadsPlayer rows={ALL} />)
  expect(screen.getByRole('heading', {level: 2}).textContent).toBe('dua-a')
  for (let i = 0; i < 34; i++) press(screen.getByRole('button', {name: /^(Считать|\d+)/}))
  expect(screen.getByRole('status').textContent).toBe('Круг 2, бусина 1')
  fireEvent.click(screen.getByRole('radio', {name: 'dua-b'}))
  expect(screen.getByRole('heading', {level: 2}).textContent).toBe('dua-b')
  expect(screen.getByRole('status').textContent).toBe('')
  press(screen.getByRole('button', {name: /^Считать/}))
  fireEvent.click(screen.getByRole('button', {name: 'Сначала'}))
  expect(screen.getByRole('status').textContent).toBe('')
  expect(localStorage.length).toBe(0)
})
