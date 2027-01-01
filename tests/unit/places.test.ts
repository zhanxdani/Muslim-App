import {beforeEach, describe, expect, test, vi} from 'vitest'
import {cityName, countryOf, HERE, loadCities, searchCity, tableOf} from '@/times/cities'
import {clocksFor, dropPlace, keepPlace, moved, nextId, parsePoint, placeAt, placeHere, savedPlaces} from '@/times/places'

const now = new Date('2027-01-10T06:00Z')
beforeEach(() => {
  const box = new Map<string, string>()
  vi.stubGlobal('localStorage', {getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k)})
})
describe('числа с карты', () => {
  test.each([
    ['42.8746, 74.5698', [42.8746, 74.5698]], ['42.8746 74.5698', [42.8746, 74.5698]], ['42,8746, 74,5698', [42.8746, 74.5698]], ['42,8746 74,5698', [42.8746, 74.5698]],
    ['42.8746° N, 74.5698° E', [42.8746, 74.5698]], ['33.8688° S, 151.2093° E', [-33.8688, 151.2093]], ['-33.8688,151.2093', [-33.8688, 151.2093]], ['−22.9, −43.2', [-22.9, -43.2]], ['42, 74', [42, 74]], ['42,74', null],
    ['Бишкек', null], ['42.8', null], ['95, 20', null], ['42.1, 200', null], ['1 2 3', null], ['', null],
  ])('%s', (text, want) => expect(parsePoint(text)).toEqual(want))
})
describe('своё место', () => {
  test('рядом с городом: имя города, готовое расписание, свои координаты для киблы', async () => {
    const cities = await loadCities(), c = placeHere(42.8456, 74.6012, cities, now)
    expect(c).toMatchObject({id: HERE, lat: '42.846', lng: '74.601', tz: 6, land: 'kg'})
    expect(cityName(c)).toBe('Моё место (Бишкек)')
    expect(tableOf(c)?.id).toBe(20001)
  })
  test('в горах далеко от города расписания нет, страна и часы остаются', async () => {
    const cities = await loadCities(), c = placeHere(41.45, 76.2, cities, now)
    expect([countryOf(c), c.tz, c.zone]).toEqual(['kg', 6, undefined])
    expect(tableOf(c)).toBeNull()
  })
  test('у границы предлагаются обе страны, ближайшая первой', async () => {
    const cities = await loadCities(), lands = (lat: number, lng: number) => clocksFor(lat, lng, cities, now).map(countryOf)
    expect(lands(42.875, 74.57).slice(0, 2)).toEqual(['kg', 'kz'])
    expect(lands(43.04, 74.71).slice(0, 2)).toEqual(['kz', 'kg'])
    expect(lands(40.53, 72.8).slice(0, 2)).toEqual(['kg', 'uz'])
    expect(lands(48.8566, 2.3522)).toEqual(['fr'])
  })
  test('человек переехал у самой границы: страна прежняя, пока она рядом', async () => {
    const cities = await loadCities(), was = placeHere(42.875, 74.57, cities, now)
    expect(countryOf(placeHere(43.04, 74.71, cities, now, was))).toBe('kg')
    expect(countryOf(placeHere(43.24, 76.9, cities, now, was))).toBe('kz')
    expect(moved(was, 42.88, 74.58)).toBe(false)
    expect(moved(was, 42.95, 74.58)).toBe(true)
  })
  test('вдали от городов часы берём с телефона', async () => {
    const cities = await loadCities(), here = Intl.DateTimeFormat().resolvedOptions().timeZone
    expect(placeHere(45.2, -110.5, cities, now).zone).toBe(here)
    expect(placeHere(48.8566, 2.3522, cities, now).zone).toBe('Europe/Paris')
  })
  test('свои места хранятся на устройстве, номера не повторяются', async () => {
    const cities = await loadCities(), paris = searchCity('Париж', cities)[0]!
    expect(nextId()).toBe(-2)
    const a = placeAt(nextId(), 'Дача', 48.5, 2.5, paris, cities); keepPlace(a)
    const b = placeAt(nextId(), 'Работа', 48.9, 2.3, paris, cities); keepPlace(b)
    expect([a.id, b.id]).toEqual([-2, -3])
    expect(savedPlaces().map(cityName)).toEqual(['Дача', 'Работа'])
    expect(a).toMatchObject({zone: 'Europe/Paris', land: 'fr', region: 'Париж'})
    dropPlace(-2)
    expect(savedPlaces().map(c => c.id)).toEqual([-3])
  })
  test('испорченная запись не мешает', () => {
    localStorage.setItem('put.places', '{"a":1}'); expect(savedPlaces()).toEqual([])
    localStorage.setItem('put.places', 'нет'); expect(savedPlaces()).toEqual([])
    localStorage.setItem('put.places', '[null,{"id":5},{"id":-2,"title":"x","lat":"a","lng":"1"}]'); expect(savedPlaces()).toEqual([])
  })
})
