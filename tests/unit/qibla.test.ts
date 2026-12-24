import {Coordinates, Qibla as adhanQibla} from 'adhan'
import {describe, expect, test} from 'vitest'
import cities from '@/data/cities.kz.json'
import {declination} from '@/qibla/declination'
import {headingOf, sideOf, steady, turn} from '@/qibla/heading'
import {phaseOf, sunAt, sunMeets, sunOverKaaba} from '@/qibla/sun'
import {LAND} from '@/qibla/land'
import {onMap, qiblaFrom, windOf} from '@/qibla/where'

const ALMATY = [43.238293, 76.945465] as const, URALSK = [51.204019, 51.370537] as const, PETROPAVL = [54.862222, 69.140833] as const, KAABA = [21.4225, 39.8262] as const
const SUN: [string, number, number, number, number][] = [
  ['2026-12-24T07:00:00Z', ...ALMATY, 182.077, 23.358], ['2027-03-20T04:30:00Z', 51.133333, 71.433333, 130.026, 27.133], ['2027-06-21T10:00:00Z', ...ALMATY, 257.884, 47.117],
  ['2027-06-21T14:30:00Z', ...PETROPAVL, 296.436, 10.345], ['2027-09-10T08:15:00Z', ...URALSK, 174.264, 43.653], ['2027-05-28T09:18:00Z', 50.300377, 57.154555, 211.646, 58.102],
  ['2029-11-02T05:00:00Z', 42.368009, 69.612769, 146.059, 26.003], ['2026-12-24T20:00:00Z', ...ALMATY, 40.731, -65.219],
]

describe('направление на Каабу', () => {
  test('совпадает с библиотекой adhan в каждом населённом пункте', () => {
    let worst = 0
    for (const c of cities as [number, string, string, string, string, number][]) worst = Math.max(worst, Math.abs(turn(adhanQibla(new Coordinates(Number(c[3]), Number(c[4]))), qiblaFrom(Number(c[3]), Number(c[4])).bearing)))
    expect(worst).toBeLessThan(0.05)
  })
  test('градусы и расстояние', () => {
    expect(qiblaFrom(...ALMATY).bearing).toBeCloseTo(246.66, 1)
    expect(qiblaFrom(...ALMATY).km).toBeGreaterThan(4185); expect(qiblaFrom(...ALMATY).km).toBeLessThan(4205)
    expect(qiblaFrom(...URALSK).bearing).toBeCloseTo(201.13, 1)
  })
  test('сторона света словами', () => {
    expect([0, 45, 90, 180, 201, 211, 225, 231, 246, 270, 359].map(windOf)).toEqual(['n', 'ne', 'e', 's', 'ssw', 'ssw', 'sw', 'sw', 'wsw', 'w', 'n'])
  })
})
describe('карта с городом в середине', () => {
  test('дорога до Мекки уходит в ту же сторону, что и коврик, и длина её верна', () => {
    for (const city of [ALMATY, URALSK, PETROPAVL]) {
      const {bearing, km} = qiblaFrom(city[0], city[1]), [x, y] = onMap(city, ...KAABA)
      expect(Math.hypot(x, y)).toBeCloseTo(km, 3)
      expect(Math.abs(turn(bearing, Math.atan2(x, -y) * 180 / Math.PI))).toBeLessThan(1e-6)
    }
    expect(onMap(ALMATY, ...ALMATY)).toEqual([0, 0])
  })
  test('север сверху, восток справа', () => {
    expect(onMap(ALMATY, 55, ALMATY[1])[1]).toBeLessThan(0); expect(onMap(ALMATY, ALMATY[0], 85)[0]).toBeGreaterThan(0)
  })
  test('город на суше, Аравия на суше, Чёрное море нет', () => {
    const inside = ([lat, lng]: readonly [number, number]) => LAND.reduce((n, ring) => {
      let hit = false
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ay, ax] = ring[i]!, [by, bx] = ring[j]!
        if (ay > lat !== by > lat && lng < ((bx - ax) * (lat - ay)) / (by - ay) + ax) hit = !hit
      }
      return hit ? n + 1 : n
    }, 0) % 2 === 1
    expect([ALMATY, URALSK, KAABA, [24, 45] as const].map(inside)).toEqual([true, true, true, true])
    expect(([[43, 34], [42, 50.5], [15, 65], [35, 20]] as const).map(inside)).toEqual([false, false, false, false])
  })
})
describe('магнитная поправка', () => {
  // модель WMM2025 на 1 июля 2027 года, библиотека geomagnetism, сверено с magvar
  test.each([['Алматы', ...ALMATY, 5.18], ['Уральск', ...URALSK, 11.53], ['Петропавловск', ...PETROPAVL, 12.95], ['Усть-Каменогорск', 49.948759, 82.628459, 6.05], ['Актау', 43.635379, 51.169135, 7.76]])('%s', (_, lat, lng, want) => {
    expect(Math.abs(declination(lat, lng) - want)).toBeLessThan(0.2)
  })
  test('за краем таблицы берётся её край, а не ерунда', () => {
    expect(declination(39, 45)).toBe(6.5); expect(declination(60, 95)).toBe(5.8)
  })
})
describe('солнце', () => {
  // библиотека suncalc 2.1.4, азимут от севера
  test.each(SUN)('%s', (iso, lat, lng, azimuth, altitude) => {
    const s = sunAt(new Date(iso), lat, lng)
    expect(Math.abs(turn(azimuth, s.azimuth))).toBeLessThan(0.05)
    // suncalc прибавляет к высоте преломление воздуха, под горизонтом оно смысла не имеет
    if (altitude > 5) expect(Math.abs(altitude - s.altitude)).toBeLessThan(0.15); else expect(s.altitude).toBeLessThan(-60)
  })
  test('летом есть минута, когда солнце точно в стороне киблы', () => {
    const {bearing} = qiblaFrom(...ALMATY), at = sunMeets(bearing, new Date('2027-06-20T19:00:00Z'), ...ALMATY)!
    expect(at.toISOString().slice(0, 10)).toBe('2027-06-21')
    const s = sunAt(at, ...ALMATY)
    expect(Math.abs(turn(s.azimuth, bearing))).toBeLessThan(0.3); expect(s.altitude).toBeGreaterThan(20)
  })
  test('где светило: тень, заря или звезда', () => {
    expect([30, 1.5, .5, -3, -7.9, -8.1, -40].map(phaseOf)).toEqual(['sun', 'sun', 'dusk', 'dusk', 'dusk', 'star', 'star'])
  })
  test('зимой в Алматы солнце садится раньше, чем доходит до киблы', () => {
    expect(sunMeets(qiblaFrom(...ALMATY).bearing, new Date('2026-12-23T19:00:00Z'), ...ALMATY)).toBeNull()
  })
  test('а в Уральске доходит и зимой', () => {
    expect(sunMeets(qiblaFrom(...URALSK).bearing, new Date('2026-12-23T19:00:00Z'), ...URALSK)).not.toBeNull()
  })
  // сверено с таблицей Утрехтского университета и ежегодными объявлениями: 09:18 и 09:27 UTC
  test.each([
    ['2026-01-01', '2026-05-28T09:18'], ['2026-06-01', '2026-07-15T09:27'], ['2026-12-24', '2027-05-28T09:18'], ['2027-05-29', '2027-07-16T09:27'],
    ['2027-08-01', '2028-05-27T09:18'], ['2028-06-01', '2028-07-15T09:27'],
  ])('над Каабой после %s: %s', (from, want) => {
    const at = sunOverKaaba(new Date(`${from}T00:00:00Z`))
    expect(at.toISOString().slice(0, 10)).toBe(want.slice(0, 10))
    expect(Math.abs(at.getTime() - Date.parse(`${want}:00Z`))).toBeLessThanOrEqual(60_000)
    expect(sunAt(at, ...KAABA).altitude).toBeGreaterThan(89.8)
    // в эту минуту солнце в Алматы стоит в стороне киблы
    expect(Math.abs(turn(sunAt(at, ...ALMATY).azimuth, qiblaFrom(...ALMATY).bearing))).toBeLessThan(0.5)
  })
})
describe('куда смотрит телефон', () => {
  test('поворот берётся по короткой стороне', () => {
    expect(turn(350, 10)).toBe(20); expect(turn(10, 350)).toBe(-20); expect(turn(0, 180)).toBe(180); expect(turn(90, 90)).toBe(0)
  })
  test('iPhone отдаёт готовый градус', () => {
    expect(headingOf({webkitCompassHeading: 250, webkitCompassAccuracy: 10, alpha: 12, beta: 3, gamma: 2}, 0, 0)).toEqual({degrees: 250, tilt: 3, off: 10})
  })
  test('iPhone ещё не знает, где север: он шлёт ноль и точность минус один, верить нельзя', () => {
    expect(headingOf({webkitCompassHeading: 0, webkitCompassAccuracy: -1, alpha: 0, beta: 0, gamma: 0}, 0, 0)).toBeNull()
  })
  test('iPad считает своим обычным положением горизонтальное, а градус отдаёт от верха вертикального', () => {
    expect(headingOf({webkitCompassHeading: 241.7, webkitCompassAccuracy: 10, alpha: 0, beta: 0, gamma: 0}, 90, 0)?.degrees).toBeCloseTo(241.7)
    expect(headingOf({webkitCompassHeading: 241.7, webkitCompassAccuracy: 10, alpha: 0, beta: 0, gamma: 0}, 0, -90)?.degrees).toBeCloseTo(151.7)
  })
  test('Android считает против часовой стрелки', () => {
    expect(headingOf({absolute: true, alpha: 270, beta: 5, gamma: -3}, 0)).toEqual({degrees: 90, tilt: 5, off: 0})
  })
  test('экран повёрнут набок', () => {
    expect(headingOf({absolute: true, alpha: 0, beta: 0, gamma: 0}, 90)?.degrees).toBe(90)
    expect(headingOf({webkitCompassHeading: 300, webkitCompassAccuracy: 5, alpha: 0, beta: 0, gamma: 0}, 90, 90)?.degrees).toBe(30)
  })
  test('экран набок и телефон наклонён в две стороны: градус того края, что сверху', () => {
    // край экрана в пространстве: матрица поворота из описания DeviceOrientation, R = Z(alpha) X(beta) Y(gamma)
    const rad = Math.PI / 180
    for (const [alpha, beta, gamma] of [[30, 10, -40], [200, -15, 35], [310, 20, 40]] as const) for (const [screen, sign] of [[90, 1], [270, -1]] as const) {
      const [a, b, g] = [alpha * rad, beta * rad, gamma * rad]
      const east = Math.cos(a) * Math.cos(g) - Math.sin(a) * Math.sin(b) * Math.sin(g), north = Math.sin(a) * Math.cos(g) + Math.cos(a) * Math.sin(b) * Math.sin(g)
      const want = Math.atan2(sign * east, sign * north) / rad
      expect(Math.abs(turn(want, headingOf({absolute: true, alpha, beta, gamma}, screen)!.degrees))).toBeLessThan(0.01)
    }
  })
  test('подсказка не мигает на границе', () => {
    const flat = {degrees: 0, tilt: 3, off: 0}
    expect([sideOf(flat, 40, null), sideOf(flat, -40, null), sideOf(flat, 4, null), sideOf(flat, 7, null), sideOf(flat, 7, 'here'), sideOf(flat, 9, 'here')]).toEqual(['right', 'left', 'here', 'right', 'here', 'right'])
    expect([sideOf(flat, -175, 'right'), sideOf(flat, 175, 'left')]).toEqual(['right', 'left'])
    const at = (tilt: number) => ({...flat, tilt})
    expect([sideOf(at(50), 40, 'right'), sideOf(at(56), 40, 'right'), sideOf(at(50), 40, 'tilt'), sideOf(at(44), 40, 'tilt')]).toEqual(['right', 'tilt', 'tilt', 'right'])
  })
  test('компас сбит: стороны не называем, даже если градус совпал с киблой', () => {
    const lost = (off: number) => ({degrees: 0, tilt: 3, off})
    expect([sideOf(lost(35), 0, null), sideOf(lost(25), 0, 'rough'), sideOf(lost(25), 0, 'here'), sideOf(lost(15), 0, 'rough')]).toEqual(['rough', 'rough', 'here', 'here'])
  })
  test('без настоящего севера градуса нет: лучше молчать, чем обмануть', () => {
    expect(headingOf({absolute: false, alpha: 120, beta: 0, gamma: 0}, 0)).toBeNull()
    expect(headingOf({absolute: true, alpha: null, beta: null, gamma: null}, 0)).toBeNull()
    expect(headingOf({alpha: NaN, beta: 0, gamma: 0, absolute: true}, 0)).toBeNull()
  })
  test('дрожь гасится, а быстрый поворот нет', () => {
    let s = 359; for (const h of [1, 358, 2, 0]) s = steady(s, h)
    expect(Math.abs(turn(0, s))).toBeLessThan(1.5)
    let f = 0; for (let i = 0; i < 12; i++) f = steady(f, 180)
    expect(Math.abs(turn(180, f))).toBeLessThan(5)
  })
})
