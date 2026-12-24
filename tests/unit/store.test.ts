// @vitest-environment jsdom
import {act, renderHook} from '@testing-library/react'
import {afterEach, beforeEach, expect, test, vi} from 'vitest'
import {addDebt, completeLesson, emptyProgress as p0, exportProgress, importProgress, level, markFast, owed, passTest, saveSpot, toggleMark, togglePrayer} from '@/progress/store'

const d = '2026-12-22'
test('урок даёт 10 опыта один раз', () => {
  const p = completeLesson(completeLesson(p0, 'purity-02', d), 'purity-02', '2026-12-23')
  expect(p.xp).toBe(10)
  expect(p.done).toEqual({'purity-02': d})
  expect(p.days).toEqual([d, '2026-12-23'])
})
test('законченный урок в следующий раз открывается с начала', () => {
  expect(completeLesson(saveSpot(p0, 'purity-02', 3), 'purity-02', d).at).toEqual({})
})
test('ступень пройдена с 8 верных, опыт один раз', () => {
  expect(passTest(p0, 'purity', 7, d)).toMatchObject({tests: {}, xp: 0})
  const p = passTest(p0, 'purity', 8, d)
  expect(p).toMatchObject({tests: {purity: d}, xp: 30})
  expect(passTest(p, 'purity', 10, d).xp).toBe(30)
  expect(passTest(p, 'purity', 3, d).tests).toEqual({purity: d})
})
test('отметка намаза без опыта, пока имам не разрешил', () => {
  expect(togglePrayer(p0, d, 'fajr', false)).toMatchObject({xp: 0, prayers: {[d]: ['fajr']}})
  expect(togglePrayer(p0, d, 'fajr', true).xp).toBe(2)
})
test('отметку намаза можно снять', () => {
  expect(togglePrayer(togglePrayer(p0, d, 'fajr', true), d, 'fajr', true)).toEqual(p0)
})
test('отметка намаза не считается учебным днём', () => expect(togglePrayer(p0, d, 'fajr', true).days).toEqual([]))
test('уровни по числу уроков', () => {
  expect([0, 6, 7, 29, 30, 38].map(level)).toEqual(['curious', 'curious', 'student', 'student', 'knows', 'knows'])
})
test('перенос через файл возвращает то же самое', () => {
  const p = togglePrayer(passTest(saveSpot(completeLesson({...p0, look: 'calm', sex: 'female', fix: {fajr: -2}}, 'purity-02', d), 'purity-03', 2), 'purity', 9, d), d, 'isha', false)
  expect(importProgress(exportProgress(p))).toEqual(p)
})
test('закладка в Коране ставится, снимается и лежит по порядку сур', () => {
  const p = toggleMark(toggleMark(toggleMark(p0, '10:2'), '2:255'), '2:3')
  expect(p.marks).toEqual(['2:3', '2:255', '10:2'])
  expect(toggleMark(p, '2:255').marks).toEqual(['2:3', '10:2'])
  expect(importProgress(exportProgress({...p, reading: '18:10', ayahSize: 3}))).toMatchObject({marks: p.marks, reading: '18:10', ayahSize: 3})
})
test('пропущенный день поста прибавляется к счёту сам, снятая отметка убирает его', () => {
  const p = markFast(markFast(p0, '2027-02-08', 'kept'), '2027-02-09', 'missed')
  expect([owed(p0), owed(p)]).toEqual([0, 1])
  expect(p.xp).toBe(0)
  expect(p.days).toEqual([])
  expect(owed(markFast(p, '2027-02-09', 'kept'))).toBe(0)
  expect(markFast(markFast(p, '2027-02-09', null), '2027-02-08', null)).toEqual(p0)
})
test('восполненный день убавляет счёт, но не ниже нуля', () => {
  const p = markFast(addDebt(p0, 2), '2027-02-09', 'missed')
  expect(owed(p)).toBe(3)
  expect(owed(addDebt(p, -1))).toBe(2)
  expect(owed(addDebt(addDebt(p, -5), 1))).toBe(1)
  // день восполнили, а потом поняли, что он не был пропущен: счёт не уходит в минус и не съедает следующий пропуск
  const back = markFast(addDebt(markFast(p0, '2027-02-09', 'missed'), -1), '2027-02-09', null)
  expect(owed(back)).toBe(0)
  expect(owed(markFast(back, '2027-02-10', 'missed'))).toBe(1)
  expect(importProgress(exportProgress(p))).toEqual(p)
})
test('чужой, битый и подправленный файл не принимается', () => {
  const bad = ['{сломано', '{"v":1}', 'null', '[]', '', JSON.stringify({...p0, v: 2}), JSON.stringify({...p0, xp: 'много'}), JSON.stringify({...p0, xp: -5}), JSON.stringify({...p0, look: 'dark'}), JSON.stringify({...p0, days: ['вчера']}), JSON.stringify({...p0, fix: {fajr: 900}}), JSON.stringify({...p0, marks: ['115:1']}), JSON.stringify({...p0, reading: 'начало'}), JSON.stringify({...p0, ayahSize: 9}), JSON.stringify({...p0, fasts: {'2027-02-08': 'да'}}), JSON.stringify({...p0, debt: 1.5})]
  expect(bad.map(importProgress)).toEqual(bad.map(() => null))
})

const fresh = async () => { vi.resetModules(); return (await import('@/progress/store')).useProgress }
beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

test('день закята из испорченного файла не принимается: от года 9999 счёт лет подвешивал экран', () => {
  for (const zakat of ['9999-12-31', '0002-01-15', '1949-12-31', 'вчера']) expect(importProgress(JSON.stringify({...p0, zakat})), zakat).toBeNull()
  expect(importProgress(JSON.stringify({...p0, zakat: '2026-01-15'}))!.zakat).toBe('2026-01-15')
})
test('прогресс сохраняется и читается после перезапуска', async () => {
  const a = renderHook(await fresh())
  act(() => a.result.current[1](p => completeLesson(p, 'purity-02', d)))
  expect(a.result.current[0].xp).toBe(10)
  const b = renderHook(await fresh())
  expect(b.result.current[0].done).toEqual({'purity-02': d})
})
test('запись старой версии без новых полей дополняется, а не пропадает', async () => {
  localStorage.setItem('put.v1', JSON.stringify({v: 1, xp: 40, done: {'purity-02': d}}))
  const {result} = renderHook(await fresh())
  expect(result.current[0]).toMatchObject({xp: 40, done: {'purity-02': d}, days: []})
  expect(localStorage.getItem('put.broken')).toBeNull()
})
test('испорченная запись: приложение открывается, старое лежит отдельно', async () => {
  localStorage.setItem('put.v1', '{"xp": 40, оборвано')
  const {result} = renderHook(await fresh())
  expect(result.current[0]).toEqual(p0)
  act(() => result.current[1](p => completeLesson(p, 'purity-02', d)))
  expect(localStorage.getItem('put.broken')).toBe('{"xp": 40, оборвано')
  expect(JSON.parse(localStorage.getItem('put.v1')!).xp).toBe(10)
})
test('хранилище запрещено: прогресс живёт до закрытия вкладки', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new DOMException('нет', 'SecurityError') })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('нет', 'SecurityError') })
  const {result} = renderHook(await fresh())
  act(() => result.current[1](p => completeLesson(p, 'purity-02', d)))
  act(() => result.current[1](p => completeLesson(p, 'purity-03', d)))
  expect(result.current[0].xp).toBe(20)
})
test('изменение из соседней вкладки не теряется', async () => {
  const {result} = renderHook(await fresh())
  act(() => result.current[1](p => completeLesson(p, 'purity-02', d)))
  localStorage.setItem('put.v1', JSON.stringify(completeLesson(result.current[0], 'purity-03', d)))
  act(() => result.current[1](p => completeLesson(p, 'purity-04', d)))
  expect(Object.keys(result.current[0].done)).toEqual(['purity-02', 'purity-03', 'purity-04'])
})
test('вид и размер текста ставятся на страницу', async () => {
  const {result} = renderHook(await fresh())
  act(() => result.current[1](p => ({...p, look: 'calm', scale: 1.3})))
  expect(document.documentElement.dataset.look).toBe('calm')
  expect(document.documentElement.style.getPropertyValue('--scale')).toBe('1.3')
})
test('прогресс из соседней вкладки виден сразу', async () => {
  const {result} = renderHook(await fresh())
  localStorage.setItem('put.v1', JSON.stringify(completeLesson(p0, 'purity-03', d)))
  act(() => { dispatchEvent(new StorageEvent('storage', {key: 'put.v1'})) })
  expect(result.current[0].xp).toBe(10)
})
test('одно непонятное поле не прячет остальной прогресс и не стирается', async () => {
  const raw = {...p0, xp: 70, done: {'purity-02': d, 'purity-03': 'вчера'}, days: [d, 'позавчера'], scale: 1.2, prayers: {[d]: ['fajr'], '2026-12-21': ['duha']}, future: {a: 1}, met: true}
  localStorage.setItem('put.v1', JSON.stringify(raw))
  const {result} = renderHook(await fresh())
  expect(result.current[0]).toMatchObject({xp: 70, done: {'purity-02': d}, days: [d], scale: 1, prayers: {[d]: ['fajr']}, met: true})
  act(() => result.current[1](p => completeLesson(p, 'purity-04', '2026-12-23')))
  const now = JSON.parse(localStorage.getItem('put.v1')!)
  expect(now).toMatchObject({xp: 80, done: {'purity-02': d, 'purity-03': 'вчера', 'purity-04': '2026-12-23'}, scale: 1.2, future: {a: 1}, met: true})
  expect(now.prayers).toEqual(raw.prayers)
  expect(now.days.toSorted()).toEqual([d, '2026-12-23', 'позавчера'].toSorted())
  act(() => result.current[1](p => ({...p, scale: 1.3})))
  expect(JSON.parse(localStorage.getItem('put.v1')!).scale).toBe(1.3)
})
test('запись более новой версии: прогресс виден и её номер остаётся', async () => {
  localStorage.setItem('put.v1', JSON.stringify({...p0, v: 2, xp: 50, done: {a: d}}))
  const {result} = renderHook(await fresh())
  expect(result.current[0]).toMatchObject({v: 1, xp: 50, done: {a: d}})
  act(() => result.current[1](p => ({...p, look: 'calm'})))
  expect(JSON.parse(localStorage.getItem('put.v1')!)).toMatchObject({v: 2, xp: 50, look: 'calm'})
})
test('файл, сохранённый до появления новых полей, загружается', () => {
  const {scale: _, fix: __, ...old} = {...p0, xp: 20, done: {a: d}}
  expect(importProgress(JSON.stringify(old))).toEqual({...p0, xp: 20, done: {a: d}})
})
test('поле с именем вроде toString не выдаёт весь прогресс за испорченный', async () => {
  localStorage.setItem('put.v1', JSON.stringify({...p0, xp: 70, done: {'purity-02': d}, met: true, toString: 1, constructor: {a: 1}}))
  const {result} = renderHook(await fresh())
  expect(result.current[0]).toMatchObject({xp: 70, done: {'purity-02': d}, met: true})
  expect(localStorage.getItem('put.broken')).toBeNull()
})
