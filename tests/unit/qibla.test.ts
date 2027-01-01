import {Coordinates, Qibla as adhanQibla} from 'adhan'
import {describe, expect, test} from 'vitest'
import cities from '@/data/cities.kz.json'
import world from '@/data/cities.world.json'
import wmm from '../fixtures/wmm.json'
import {declination} from '@/qibla/declination'
import {headingOf, sideOf, steady, turn} from '@/qibla/heading'
import {phaseOf, sunAt, sunMeets, sunOverKaaba, sunSeen} from '@/qibla/sun'
import {frame, inside, loadLand, soil, stepOf} from '@/qibla/land'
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
  test('на суше то, что на суше, в море то, что в море, по всему миру', async () => {
    const land = await loadLand(), dry = ([lat, lng]: readonly [number, number]) => land.filter(r => inside(lat, lng, r)).length % 2 === 1
    expect([ALMATY, URALSK, KAABA, [24, 45], [55.75, 37.62], [48.85, 2.35], [52.3, -1.5], [40.7, -76], [-33, 148], [64.8, -18.5]] as const).toSatisfy((all: readonly (readonly [number, number])[]) => all.every(dry))
    expect(([[43, 34], [42, 50.5], [15, 65], [35, 20], [57, 3], [45, -40], [-35, 160]] as const).map(dry)).toEqual(Array(7).fill(false))
  })
  test('масштаб свой: от города до Мекки на рисунке всегда одинаково, круги не дальше края Земли', () => {
    for (const [lat, lng] of [ALMATY, [55.75, 37.62], [24.47, 39.61], [34.05, -118.24], [-33.87, 151.21], [-17.5, -149.6]] as const) {
      const {x, y, rings, step, scale} = frame(lat, lng)
      expect(Math.abs(Math.hypot(x, y) - 420), `${lat}`).toBeLessThan(2)
      expect(rings.length).toBeGreaterThan(2); expect(rings.length).toBeLessThan(13)
      expect(Math.abs(rings[0]! * scale - step)).toBeLessThan(scale)
    }
    expect([14_000, 4200, 2400, 400, 200, 40].map(stepOf)).toEqual([2000, 1000, 500, 100, 50, 10])
  })
  test('точка напротив города попала на сушу: карта не выворачивается', async () => {
    const land = await loadLand(), edges = (lat: number, lng: number) => soil(land, lat, lng, 20).includes('a1001 1001')
    // напротив Мадрида Новая Зеландия, напротив Шанхая Аргентина, напротив Бишкека океан
    expect([edges(40.42, -3.7), edges(31.2, 121.5), edges(42.87, 74.57)]).toEqual([true, true, false])
  })
})
describe('направление из любой точки мира', () => {
  test('совпадает с библиотекой adhan в каждом городе', () => {
    let worst = 0
    for (const c of (world as unknown as {cities: [number, string, string, string, number, number][]}).cities) if (qiblaFrom(c[4], c[5]).km > 50) worst = Math.max(worst, Math.abs(turn(adhanQibla(new Coordinates(c[4], c[5])), qiblaFrom(c[4], c[5]).bearing)))
    expect(worst).toBeLessThan(0.1)
  })
  // на здравый смысл: из Европы на юго-восток, из Нью-Йорка на северо-восток, из Сиднея на запад, из Кейптауна на север
  test.each([['Москва', 55.752, 37.616, 176], ['Стамбул', 41.008, 28.978, 152], ['Лондон', 51.509, -.126, 119], ['Берлин', 52.52, 13.41, 137], ['Нью-Йорк', 40.714, -74.006, 58], ['Сидней', -33.868, 151.207, 277], ['Кейптаун', -33.925, 18.424, 23]])('%s', (_, lat, lng, want) => {
    expect(Math.abs(turn(want, qiblaFrom(lat, lng).bearing))).toBeLessThan(1)
  })
})
describe('магнитная поправка', () => {
  // контрольное значение самой модели: 1 июля 2027 года, 13° южной широты, 59° западной долготы
  test('контрольная точка WMM2025', () => { expect(declination(-13, -59, new Date('2027-07-02'))).toBeCloseTo(-17.49, 1) })
  // модель WMM2025 на 1 июля 2027 года, библиотека geomagnetism, сверено с magvar
  test.each([['Алматы', ...ALMATY, 5.18], ['Уральск', ...URALSK, 11.53], ['Петропавловск', ...PETROPAVL, 12.95], ['Усть-Каменогорск', 49.948759, 82.628459, 6.05], ['Актау', 43.635379, 51.169135, 7.76]])('%s', (_, lat, lng, want) => {
    expect(Math.abs(declination(lat, lng, new Date('2027-07-01')) - want)).toBeLessThan(0.05)
  })
  test.each(wmm as [number, number, string, number][])('%s, %s, %s', (lat, lng, at, want) => {
    expect(Math.abs(turn(want, declination(lat, lng, new Date(at))))).toBeLessThan(0.05)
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
  test('на юге солнце идёт справа налево, а до киблы всё равно доходит', () => {
    for (const [lat, lng, from] of [[-33.868, 151.207, '2027-01-09T13:00:00Z'], [-33.925, 18.424, '2027-06-20T22:00:00Z'], [-6.2, 106.85, '2027-03-09T17:00:00Z']] as const) {
      const {bearing} = qiblaFrom(lat, lng), at = sunMeets(bearing, new Date(from), lat, lng)!, s = sunAt(at, lat, lng)
      expect(Math.abs(turn(s.azimuth, bearing)), `${lat}`).toBeLessThan(0.3); expect(s.altitude).toBeGreaterThanOrEqual(4)
    }
  })
  test('когда солнце над Каабой, в Европе день, в Америке ночь', () => {
    const at = new Date('2027-05-28T09:18:00Z')
    expect([sunSeen(at, 55.75, 37.62), sunSeen(at, 51.5, -.13), sunSeen(at, 40.71, -74), sunSeen(at, 34.05, -118.24)]).toEqual([true, true, false, false])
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
