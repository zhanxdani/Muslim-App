// @vitest-environment jsdom
import {cleanup, fireEvent, render, screen} from '@testing-library/react'
import {afterEach, beforeEach, expect, test} from 'vitest'
import type {Question} from '@/content/schema'
import {updateProgress, emptyProgress} from '@/progress/store'
import {StageTestPlayer} from '@/ui/StageTestPlayer'
import {question} from './fixtures'

const stageTest = {id: 'test-purity', stage: 'purity' as const, questions: Array.from({length: 10}, (_, i) => question(i) as Question), review: null, approved: false}
const progress = () => JSON.parse(localStorage.getItem('put.v1')!)
beforeEach(() => updateProgress(() => ({...emptyProgress, met: true})))
afterEach(cleanup)

const pass = (right: number) => {
  for (let i = 0; i < 10; i++) {
    fireEvent.click(screen.getByRole('button', {name: i < right ? 'Да' : 'Нет'}))
    fireEvent.click(screen.getByRole('button', {name: 'Дальше'}))
  }
}
test('7 из 10: попробовать ещё раз, ничего не отнято', () => {
  render(<StageTestPlayer test={stageTest} books={[]} />)
  pass(7)
  expect(screen.getByRole('heading', {name: 'Попробуйте ещё раз'})).toBeTruthy()
  expect(screen.getByText(/7 из 10/)).toBeTruthy()
  expect(progress()).toMatchObject({tests: {}, xp: 0})
})
test('после неудачи можно сразу начать заново и пройти', () => {
  render(<StageTestPlayer test={stageTest} books={[]} />)
  pass(7)
  fireEvent.click(screen.getByRole('button', {name: 'Пройти ещё раз'}))
  pass(8)
  expect(screen.getByRole('heading', {name: 'Ступень пройдена'})).toBeTruthy()
  expect(progress()).toMatchObject({xp: 30})
  expect(Object.keys(progress().tests)).toEqual(['purity'])
})
test('в проверке ошибочный вопрос не возвращается', () => {
  render(<StageTestPlayer test={stageTest} books={[]} />)
  fireEvent.click(screen.getByRole('button', {name: 'Нет'}))
  expect(screen.queryByText(/ещё вернётся/)).toBeNull()
})
test('после ответа чтец экрана остаётся на месте, второй ответ не принимается', () => {
  render(<StageTestPlayer test={stageTest} books={[]} />)
  const yes = screen.getByRole('button', {name: 'Да'})
  yes.focus()
  fireEvent.click(yes)
  expect(document.activeElement).toBe(yes)
  expect((yes as HTMLButtonElement).disabled).toBe(false)
  expect(yes.getAttribute('aria-disabled')).toBe('true')
  fireEvent.click(screen.getByRole('button', {name: 'Нет'}))
  expect(screen.queryByText('Верно.') ?? screen.queryByText(/Верно/)).not.toBeNull()
})
