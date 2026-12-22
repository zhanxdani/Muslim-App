// @vitest-environment jsdom
import {cleanup, fireEvent, render, screen} from '@testing-library/react'
import {afterEach, expect, test, vi} from 'vitest'
import {Solo} from '@/ui/Solo'

afterEach(cleanup)
const show = () => {
  const first = vi.fn(), second = vi.fn()
  render(<Solo closeLabel="Закрыть" step={0} total={1} label="1 из 1"><button onClick={first}>Дальше</button><button onClick={second}>Готово</button></Solo>)
  return {first, second, press: (name: string, detail: number) => fireEvent.click(screen.getByRole('button', {name}), {detail})}
}
test('второе нажатие двойного касания не попадает в кнопку, которая появилась на том же месте', () => {
  const {second, press} = show()
  press('Дальше', 1)
  press('Готово', 2)
  expect(second).not.toHaveBeenCalled()
  press('Готово', 1)
  expect(second).toHaveBeenCalledTimes(1)
})
test('двойное нажатие на одну кнопку считается за два', () => {
  const {first, press} = show()
  press('Дальше', 1)
  press('Дальше', 2)
  expect(first).toHaveBeenCalledTimes(2)
})
