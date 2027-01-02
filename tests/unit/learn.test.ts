import {expect, test} from 'vitest'
import {merge, shared} from '@/account/merge'
import {GAPS, learnAyah, recall, stateOf} from '@/learn/plan'
import {begin, next, redo, steps, veiled} from '@/learn/run'
import {emptyProgress, importProgress, type Progress} from '@/progress/store'
import {addDays} from '@/progress/streak'
import {wayOf} from '@/ui/way'

const day = '2027-01-02'
const known = (n: number, step = 0, at = day): Progress => ({...emptyProgress, learn: {112: {n, step, day: at}}})

test('аят за аятом: сура выучена, когда выучен последний, и первый раз повторяется завтра', () => {
  let p = learnAyah(emptyProgress, 112, 1, day)
  expect(p.learn[112]).toEqual({n: 1, step: 0, day})
  expect(stateOf(p.learn[112], 4, day)).toEqual({kind: 'part', n: 1})
  for (const a of [2, 3, 4]) p = learnAyah(p, 112, a, day)
  expect(stateOf(p.learn[112], 4, day)).toEqual({kind: 'rest', days: 1})
  expect(stateOf(p.learn[112], 4, addDays(day, 1))).toEqual({kind: 'due'})
  expect(stateOf(undefined, 4, day)).toEqual({kind: 'new'})
  // старый аят выученного не отнимает
  expect(learnAyah(p, 112, 2, day).learn[112]!.n).toBe(4)
})
test('опыта, дней учёбы и наград за заучивание нет', () => {
  const p = recall(learnAyah(emptyProgress, 108, 3, day), 108, true, addDays(day, 1))
  expect({...p, learn: {}}).toEqual(emptyProgress)
})
test('сроки растут, пока суру помнят, а после ошибки она вернётся завтра', () => {
  let p = known(4), at = day
  for (const gap of GAPS.slice(1)) { at = addDays(at, GAPS[p.learn[112]!.step]!); p = recall(p, 112, true, at); expect(stateOf(p.learn[112], 4, at)).toEqual({kind: 'rest', days: gap}) }
  at = addDays(at, 60); p = recall(p, 112, true, at)
  expect(stateOf(p.learn[112], 4, at)).toEqual({kind: 'rest', days: 60})
  p = recall(p, 112, false, at)
  expect(stateOf(p.learn[112], 4, at)).toEqual({kind: 'rest', days: 1})
})
test('повторить раньше срока можно, но срок от этого не растёт', () => {
  const p = known(4, 2)
  expect(recall(p, 112, true, addDays(day, 3))).toEqual(p)
  expect(recall(p, 112, false, addDays(day, 3)).learn[112]).toEqual({n: 4, step: 0, day: addDays(day, 3)})
})
test('часы телефона ушли вперёд и вернулись: сура не пропадает на годы', () => {
  expect(stateOf({n: 4, step: 1, day: '2031-01-01'}, 4, day)).toEqual({kind: 'rest', days: 3})
  expect(recall(known(4, 1, '2031-01-01'), 112, true, day).learn[112]).toEqual({n: 4, step: 1, day})
})
test('занятие: прочитать, закрыть половину слов, другую половину, сказать по памяти, соединить', () => {
  expect(steps(1)).toEqual([{kind: 'read', a: 1}, {kind: 'gaps', a: 1, odd: 0}, {kind: 'gaps', a: 1, odd: 1}, {kind: 'heart', a: 1}])
  expect(steps(3).at(-1)).toEqual({kind: 'join', a: 3})
  expect(veiled({kind: 'gaps', a: 1, odd: 0}, 5)).toEqual([1, 3])
  expect(veiled({kind: 'gaps', a: 1, odd: 1}, 5)).toEqual([0, 2, 4])
  expect(veiled({kind: 'read', a: 1}, 3)).toEqual([])
  expect(veiled({kind: 'heart', a: 1}, 3)).toEqual([0, 1, 2])
})
test('начало зависит от того, что уже выучено и когда', () => {
  expect(begin(undefined, 4, day)).toMatchObject({mode: 'learn', a: 1, i: 0, tasks: steps(1)})
  // в тот же день сразу новый аят, в другой сначала вспомнить прежние
  expect(begin({n: 2, step: 0, day}, 4, day).tasks[0]).toEqual({kind: 'read', a: 3})
  expect(begin({n: 2, step: 0, day}, 4, addDays(day, 1)).tasks.slice(0, 2)).toEqual([{kind: 'join', a: 2}, {kind: 'read', a: 3}])
  expect(begin({n: 4, step: 0, day}, 4, day)).toMatchObject({mode: 'review', tasks: [{kind: 'review', a: 4}]})
  // в испорченной записи аятов больше, чем в суре
  expect(begin({n: 99, step: 0, day}, 4, day).mode).toBe('review')
})
test('не получилось по памяти: те же слова закрываются снова, по шагам', () => {
  const r = {...begin(undefined, 4, day), i: 3}
  expect(redo(r).i).toBe(1)
  const j = {...begin({n: 2, step: 0, day}, 4, addDays(day, 1)), i: 0}
  expect(redo(j)).toMatchObject({i: 0, turn: 1})
})
test('в повторении трудные аяты проходят отдельно, остальные нет', () => {
  const r = begin({n: 4, step: 0, day}, 4, day)
  expect(next(r, [])).toMatchObject({over: true, slips: []})
  const hard = next(r, [3, 1])
  expect(hard).toMatchObject({over: false, i: 1, slips: [1, 3]})
  expect(hard.tasks.slice(1)).toEqual([{kind: 'read', a: 1}, {kind: 'gaps', a: 1, odd: 0}, {kind: 'heart', a: 1}, {kind: 'read', a: 3}, {kind: 'gaps', a: 3, odd: 0}, {kind: 'heart', a: 3}])
  expect(redo({...hard, i: 6}).i).toBe(5)
  // вернулись и сказали суру ещё раз: проходят только новые запинки, но сура всё равно придёт завтра
  const again = next({...hard, i: 0}, [2])
  expect(again).toMatchObject({i: 1, slips: [1, 2, 3]})
  expect(again.tasks.map(t => t.a)).toEqual([4, 2, 2, 2])
  expect(next({...hard, i: 0}, [])).toMatchObject({over: true, slips: [1, 3]})
})
test('выученное переживает файл, а чужое в нём не ломает остальное', () => {
  const p = known(4, 2)
  expect(importProgress(JSON.stringify(p))).toEqual(p)
  const {learn: _, ...old} = p
  expect(importProgress(JSON.stringify(old))!.learn).toEqual({})
  expect(importProgress(JSON.stringify({...p, learn: {sana: {n: 3, step: 0, day}}}))!.learn.sana).toEqual({n: 3, step: 0, day})
  for (const bad of [{'Сана': {n: 1, step: 0, day}}, {'sa-na': {n: 1, step: 0, day}}, {115: {n: 1, step: 0, day}}, {112: {n: -1, step: 0, day}}, {112: {n: 1, step: 6, day}}, {112: {n: 1, step: 0, day: 'вчера'}}]) expect(importProgress(JSON.stringify({...p, learn: bad})), JSON.stringify(bad)).toBeNull()
})
test('два устройства: выученное не пропадает, из двух повторений берётся позднее', () => {
  const join = (a: Progress['learn'], b: Progress['learn'], base: Progress | null = null) => merge(base && shared(base), shared({...emptyProgress, learn: a}), shared({...emptyProgress, learn: b})).learn
  const k = (n: number, step: number, at = day) => ({n, step, day: at})
  expect(join({112: k(2, 0)}, {108: k(3, 1)})).toEqual({112: k(2, 0), 108: k(3, 1)})
  expect(join({112: k(2, 0, addDays(day, 1))}, {112: k(3, 0)})).toEqual({112: k(3, 0)})
  expect(join({112: k(4, 0, addDays(day, 2))}, {112: k(4, 2)})).toEqual({112: k(4, 0, addDays(day, 2))})
  // в один день на одном устройстве сбились, на другом нет: лучше повторить
  expect(join({112: k(4, 2)}, {112: k(4, 0)})).toEqual({112: k(4, 0)})
  expect(join({112: k(4, 1, addDays(day, 1))}, {112: k(4, 0)}, known(4))).toEqual({112: k(4, 1, addDays(day, 1))})
})
test('слова намаза учатся так же, как суры, и лежат рядом с ними', () => {
  let p = learnAyah(known(4), 'sana', 3, day)
  expect(p.learn).toEqual({112: {n: 4, step: 0, day}, sana: {n: 3, step: 0, day}})
  p = recall(p, 'sana', true, addDays(day, 1))
  expect(stateOf(p.learn.sana, 3, addDays(day, 1))).toEqual({kind: 'rest', days: 3})
  expect({...p, learn: {}}).toEqual(emptyProgress)
  // одна строка: прочитать, вспомнить, сказать, без «подряд»
  expect(begin(undefined, 1, day).tasks.map(t => t.kind)).toEqual(['read', 'gaps', 'gaps', 'heart'])
})
test('слова намаза лежат в «Намазе», занятие открывается без меню', () => {
  expect(wayOf('/namaz/', '/namaz/naizust/')).toBe('right')
  expect(wayOf('/namaz/naizust/', '/namaz/')).toBe('left')
  expect(wayOf('/namaz/naizust/', '/namaz/naizust/sana/')).toBe('in')
  expect(wayOf('/namaz/naizust/sana/', '/namaz/naizust/')).toBe('out')
  expect(wayOf('/namaz/', '/namaz/fajr/')).toBe('in')
  expect(wayOf('/koran/naizust/', '/namaz/naizust/')).toBe('left')
})
test('заучивание лежит в «Коране», занятие открывается без меню', () => {
  expect(wayOf('/koran/', '/koran/naizust/')).toBe('right')
  expect(wayOf('/koran/naizust/', '/koran/')).toBe('left')
  expect(wayOf('/koran/naizust/', '/koran/naizust/112/')).toBe('in')
  expect(wayOf('/koran/naizust/112/', '/koran/naizust/')).toBe('out')
  expect(wayOf('/urok/prayer-06/', '/koran/naizust/112/')).toBe('right')
  expect(wayOf('/', '/koran/naizust/112/')).toBe('in')
})
