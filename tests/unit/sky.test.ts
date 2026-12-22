// @vitest-environment jsdom
import {beforeEach, expect, test} from 'vitest'
import {bootScript} from '@/progress/boot'
import {marksOf, rememberSky, skyAt, skyNow, SKY_KEY, USUAL} from '@/ui/scene/sky'

const almaty = {date: '2026-12-22', fajr: '05:55', sunrise: '07:18', dhuhr: '11:53', asr: '14:41', maghrib: '16:23', isha: '17:46'}
beforeEach(() => localStorage.clear())

test('небо меняется вместе с временами намаза', () => {
  const m = marksOf(almaty)
  for (const [clock, sky] of [[0, 'isha'], [354, 'isha'], [355, 'fajr'], [437, 'fajr'], [438, 'day'], [880, 'day'], [881, 'asr'], [982, 'asr'], [983, 'maghrib'], [1065, 'maghrib'], [1066, 'isha'], [1439, 'isha']] as const) expect(skyAt(clock, m), String(clock)).toBe(sky)
})
test('летом на севере иша бывает после полуночи', () => {
  const m = marksOf({...almaty, fajr: '02:40', sunrise: '04:50', asr: '18:30', maghrib: '22:10', isha: '00:20'})
  expect([skyAt(1430, m), skyAt(10, m), skyAt(30, m), skyAt(170, m)]).toEqual(['maghrib', 'maghrib', 'isha', 'fajr'])
})
test('часы городские, а не телефонные', () => {
  rememberSky(almaty, 5)
  expect(skyNow(new Date('2026-12-22T10:00:00Z'))).toBe('asr')
  expect(skyNow(new Date('2026-12-22T20:00:00Z'))).toBe('isha')
})
test('битая запись не мешает: небо по обычным часам', () => {
  for (const bad of ['{', '5', '{"tz":5,"marks":[1]}', '{"marks":[1,2,3,4,5]}']) { localStorage.setItem(SKY_KEY, bad); expect(skyNow(new Date(2026, 11, 22, 12))).toBe('day') }
  expect(skyAt(720, USUAL)).toBe('day')
})
test('до запуска программы стоит то же небо, что и после', () => {
  for (const set of [() => localStorage.clear(), () => rememberSky(almaty, 5), () => localStorage.setItem(SKY_KEY, '{')]) {
    set(); delete document.documentElement.dataset.sky
    new Function(bootScript)()
    expect(document.documentElement.dataset.sky).toBe(skyNow())
  }
})
