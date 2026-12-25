import {expect, test} from 'vitest'
import {merge, shared} from '@/account/merge'
import {completeLesson, completeReview, emptyProgress as p0, markFast, passTest, toggleMark, togglePrayer, xpEarned, type Progress} from '@/progress/store'

const d1 = '2026-12-22', d2 = '2026-12-23'
const join = (base: Progress | null, mine: Progress, theirs: Progress) => merge(base && shared(base), shared(mine), shared(theirs))
const base = completeLesson(p0, 'intro-01', d1)

test('уроки с двух устройств складываются, опыт без потерь и повторов', () => {
  const now = join(base, completeLesson(base, 'intro-02', d2), completeLesson(completeLesson(base, 'intro-02', d1), 'intro-03', d1))
  expect(now.done).toEqual({'intro-01': d1, 'intro-02': d1, 'intro-03': d1})
  expect(now.xp).toBe(30)
  expect(now.days).toEqual([d1, d2])
})
test('порядок устройств не важен', () => {
  const a = passTest(toggleMark(completeLesson(base, 'intro-02', d2), '2:255'), 'intro', 9, d2), b = completeReview(toggleMark(base, '1:1'), [], ['intro-01/q1'], d2)
  const ab = join(base, a, b), ba = join(base, b, a)
  expect(ab).toEqual(ba)
  expect(ab).toMatchObject({xp: xpEarned({...p0, ...ab}), marks: ['1:1', '2:255'], weak: ['intro-01/q1'], reviews: {[d2]: 1}, tests: {intro: d2}})
})
test('повторения одного дня с двух устройств складываются', () => {
  expect(join(base, completeReview(base, [], [], d2), completeReview(completeReview(base, [], [], d2), [], [], d2)).reviews).toEqual({[d2]: 3})
})
test('снятая отметка не возвращается', () => {
  const was = togglePrayer(togglePrayer(toggleMark(base, '2:255'), d1, 'fajr', false), d1, 'asr', false)
  const now = join(was, togglePrayer(toggleMark(was, '2:255'), d1, 'fajr', false), togglePrayer(was, d1, 'isha', false))
  expect(now.marks).toEqual([])
  expect(now.prayers).toEqual({[d1]: ['asr', 'isha']})
})
test('настройку берём с того устройства, где её меняли', () => {
  expect(join(base, {...base, goal: 20}, {...base, look: 'calm'})).toMatchObject({goal: 20, look: 'calm'})
  expect(join(base, {...base, goal: 20}, {...base, goal: 30}).goal).toBe(20)
  expect(join(base, {...base, zakat: '2026-03-01'}, base).zakat).toBe('2026-03-01')
  expect(join({...base, zakat: '2026-03-01'}, {...base, zakat: null}, {...base, zakat: '2026-03-01'}).zakat).toBeNull()
})
test('запись прошлой встречи сделала старая версия, нового поля в ней нет: чужое новое не стирается', () => {
  const {zakat: _z, goal: _g, fasts: _f, ...old} = shared(base)
  const now = merge(old as never, shared(base), shared({...base, zakat: '2026-03-01', goal: 20, fasts: {[d1]: 'missed'}}))
  expect(now).toMatchObject({zakat: '2026-03-01', goal: 20, fasts: {[d1]: 'missed'}})
})
test('место в уроке: дальше из двух, у пройденного урока его нет', () => {
  const at = (n: number, id = 'intro-02') => ({...base, at: {[id]: n}})
  expect(join(base, at(2), at(4)).at).toEqual({'intro-02': 4})
  expect(join(at(2), at(2), completeLesson(at(2), 'intro-02', d2)).at).toEqual({})
  expect(join(base, at(3), completeLesson(base, 'intro-02', d2)).at).toEqual({})
})
test('пропущенные дни поста не удваиваются и не теряются', () => {
  const owes = {...p0, debt: 5}
  expect(join(owes, {...owes, debt: 4}, {...owes, debt: 3}).debt).toBe(2) // восполнили один день здесь и два там
  expect(join(null, owes, owes).debt).toBe(5)
  expect(join(p0, markFast(p0, d1, 'missed'), markFast(p0, d2, 'kept')).fasts).toEqual({[d1]: 'missed', [d2]: 'kept'})
  const one = markFast(owes, d1, 'missed')
  expect(join(one, markFast(one, d1, null), one).fasts).toEqual({})
})
test('первый вход на новом устройстве: побеждает аккаунт, занятия устройства добавляются', () => {
  const now = join(null, completeLesson(p0, 'intro-05', d2), {...base, met: true, look: 'calm', goal: 30, sex: 'female', reading: '2:255'})
  expect(now).toMatchObject({look: 'calm', goal: 30, sex: 'female', reading: '2:255', xp: 20, met: true})
  expect(Object.keys(now.done)).toEqual(['intro-01', 'intro-05'])
})
test('город, минуты мечети и размер букв остаются на устройстве', () => {
  const keys = Object.keys(shared({...p0, cityId: 72, fix: {fajr: 2}, scale: 1.3, ayahSize: 3}))
  for (const k of ['cityId', 'fix', 'method', 'asr', 'scale', 'ayahSize']) expect(keys).not.toContain(k)
})
test('лишний опыт из старой записи не пропадает', () => expect(join(null, {...base, xp: 45}, base).xp).toBe(45))
