// @vitest-environment jsdom
import {cleanup, fireEvent, render, screen} from '@testing-library/react'
import {afterEach, beforeEach, expect, test} from 'vitest'
import {emptyProgress, updateProgress} from '@/progress/store'
import {PrayerMarks} from '@/ui/PrayerMarks'

const xp = () => JSON.parse(localStorage.getItem('put.v1')!).xp
beforeEach(() => updateProgress(() => ({...emptyProgress, met: true, xp: 10})))
afterEach(cleanup)
const fajr = () => screen.getAllByRole('checkbox', {name: 'Фаджр'})[0]!

test('пока имам не согласился: опыта нет и слов о нём нет', () => {
  render(<PrayerMarks xp={false} />)
  fireEvent.click(fajr())
  expect(xp()).toBe(10)
  expect(screen.queryByText(/саваб/)).toBeNull()
})
test('если имам согласится: опыт есть и рядом сказано, что это не савабы', () => {
  render(<PrayerMarks xp />)
  fireEvent.click(fajr())
  expect(xp()).toBe(12)
  expect(screen.queryByText('Это не савабы, а знак для вас.')).not.toBeNull()
  fireEvent.click(fajr())
  expect(xp()).toBe(10)
})
