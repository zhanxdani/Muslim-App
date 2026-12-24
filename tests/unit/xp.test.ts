import {describe, expect, it} from 'vitest'
import {completeLesson, completeReview, emptyProgress, levelOf, passTest, xpToday, type Progress} from '../../src/progress/store'

const day = '2026-12-24'
describe('уровень по опыту', () => {
  it('пороги растут понемногу: 0, 30, 70, 120, 180', () => {
    expect([0, 29, 30, 69, 70, 120, 180, 530].map(x => levelOf(x).n)).toEqual([1, 1, 2, 2, 3, 4, 5, 9])
  })
  it('видно, сколько набрано внутри уровня и сколько нужно до следующего', () => {
    expect(levelOf(130)).toEqual({n: 4, from: 120, to: 180, part: 10 / 60})
    expect(levelOf(0)).toEqual({n: 1, from: 0, to: 30, part: 0})
  })
})
describe('опыт за сегодня', () => {
  it('складывается из уроков, проверок и повторений этого дня', () => {
    let p: Progress = {...emptyProgress, done: {'intro-01': '2026-12-23'}, xp: 10}
    expect(xpToday(p, day)).toBe(0)
    p = completeLesson(p, 'intro-02', day)
    p = passTest(p, 'intro', 9, day)
    p = completeReview(p, [], [], day)
    expect(xpToday(p, day)).toBe(50)
    expect(p.xp).toBe(60)
  })
})
describe('повторение', () => {
  it('даёт 10 опыта, но не больше трёх раз в день: очки не копят перебором', () => {
    let p: Progress = emptyProgress
    for (let i = 0; i < 5; i++) p = completeReview(p, [], [], day)
    expect(p.xp).toBe(30)
    expect(p.reviews).toEqual({[day]: 5})
    expect(xpToday(p, day)).toBe(30)
    expect(completeReview(p, [], [], '2026-12-25').xp).toBe(40)
  })
  it('верный ответ убирает вопрос из трудных, ошибка кладёт его туда', () => {
    const p = completeReview({...emptyProgress, weak: ['a/q1', 'a/q2']}, ['a/q1', 'b/q1'], ['c/q3', 'a/q2'], day)
    expect(p.weak).toEqual(['a/q2', 'c/q3'])
    expect(p.days).toEqual([day])
  })
})
it('ошибка в уроке запоминается для повторения, опыт за неё не отнимается', () => {
  const p = completeLesson({...emptyProgress, xp: 20}, 'intro-02', day, ['intro-02/q2'])
  expect(p.weak).toEqual(['intro-02/q2'])
  expect(p.xp).toBe(30)
  expect(completeLesson({...p, weak: []}, 'intro-02', day, ['intro-02/q2', 'intro-02/q2']).weak).toEqual(['intro-02/q2'])
})
it('огромный опыт из чужого файла не подвешивает экран', () => {
  const t = performance.now(), big = levelOf(Number.MAX_SAFE_INTEGER)
  expect(performance.now() - t).toBeLessThan(20)
  expect(big.from).toBeLessThanOrEqual(Number.MAX_SAFE_INTEGER)
  expect(big.to).toBeGreaterThan(Number.MAX_SAFE_INTEGER)
  for (let xp = 0; xp < 3000; xp++) { const {from, to} = levelOf(xp); expect(from <= xp && xp < to, String(xp)).toBe(true) }
})
