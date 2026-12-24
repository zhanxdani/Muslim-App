import {expect, test} from 'vitest'
import {addDays, bestStreak, localDay, streak} from '@/progress/streak'

test('сегодня ещё не занимался: серия цела', () => expect(streak(['2026-12-20', '2026-12-21'], '2026-12-22')).toBe(2))
test('один пропуск за 7 дней прощён', () => expect(streak(['2026-12-19', '2026-12-21', '2026-12-22'], '2026-12-22')).toBe(3))
test('второй пропуск за 7 дней обрывает', () => expect(streak(['2026-12-17', '2026-12-19', '2026-12-21', '2026-12-22'], '2026-12-22')).toBe(3))
test('два дня подряд без занятий обрывают', () => expect(streak(['2026-12-18', '2026-12-19', '2026-12-22'], '2026-12-22')).toBe(1))
test('пропуск раз в неделю прощается каждую неделю', () => {
  const days = ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-21', '2026-12-22']
  expect(streak(days, '2026-12-22')).toBe(12)
})
test('серия переходит через конец года и не считает старое', () => {
  expect(streak(['2026-12-31', '2027-01-01'], '2027-01-01')).toBe(2)
  expect(streak(['2026-11-01'], '2026-12-22')).toBe(0)
  expect(streak([], '2026-12-22')).toBe(0)
})
test('сегодняшняя дата берётся по часам телефона', () => {
  expect(localDay(new Date(2026, 11, 22, 0, 5))).toBe('2026-12-22')
  expect(localDay(new Date(2026, 0, 3, 23, 55))).toBe('2026-01-03')
})
test('лучшая серия: быстрый счёт сходится с прямым на случайных днях', () => {
  let seed = 7
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  for (let n = 0; n < 60; n++) {
    const often = 0.5 + random() / 2, days = Array.from({length: 90}, (_, i) => addDays('2026-10-05', i)).filter(() => random() < often)
    const straight = days.reduce((best, day) => Math.max(best, streak(days.filter(x => x <= day), day)), 0)
    expect(bestStreak([...days].reverse())).toBe(straight)
  }
  expect(bestStreak([])).toBe(0)
})
test('лучшая серия за три года учёбы считается незаметно быстро', () => {
  const days = Array.from({length: 1000}, (_, i) => addDays('2024-01-01', i)), start = performance.now()
  expect(bestStreak(days)).toBe(1000)
  expect(performance.now() - start).toBeLessThan(30)
})
