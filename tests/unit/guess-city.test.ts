import {describe, expect, test} from 'vitest'
import {bigCities, cityName, countryOf, guessCity, loadCities} from '@/times/cities'

const all = await loadCities(), name = (zone: string) => { const one = guessCity(zone, all); return one && cityName(one) }
const OURS = {'Asia/Bishkek': 'Бишкек', 'Asia/Almaty': 'Алматы', 'Asia/Qostanay': 'Костанай', 'Asia/Qyzylorda': 'Кызылорда', 'Asia/Aqtobe': 'Актобе', 'Asia/Aqtau': 'Актау', 'Asia/Atyrau': 'Атырау', 'Asia/Oral': 'Уральск'}

describe('город по часам телефона', () => {
  test('Кыргызстан и Казахстан узнаём сразу, без большого списка', () => {
    for (const [zone, city] of Object.entries(OURS)) expect(cityName(guessCity(zone)!), zone).toBe(city)
  })
  test('города под рукой те же, что в большом списке', () => {
    for (const one of [...bigCities, ...Object.keys(OURS).map(z => guessCity(z)!)]) expect(one).toEqual(all.find(c => c.id === one.id))
    expect(new Set(bigCities.map(countryOf))).toEqual(new Set(['kg', 'kz']))
  })
  test('в других странах это город, давший поясу имя, потом столица, потом самый большой', () => {
    expect(['Europe/Moscow', 'Europe/Istanbul', 'Europe/Amsterdam', 'Asia/Bangkok', 'Asia/Riyadh', 'America/New_York', 'Asia/Shanghai', 'Europe/Kiev', 'Asia/Damascus'].map(name))
      .toEqual(['Москва', 'Стамбул', 'Амстердам', 'Бангкок', 'Эр-Рияд', 'Нью-Йорк', 'Шанхай', 'Киев', 'Дамаск'])
  })
  test('старое и новое имя одних часов дают один город', () => {
    for (const [a, b] of [['Asia/Calcutta', 'Asia/Kolkata'], ['Europe/Kiev', 'Europe/Kyiv'], ['Asia/Saigon', 'Asia/Ho_Chi_Minh'], ['Asia/Katmandu', 'Asia/Kathmandu']] as const) { expect(name(a), a).toBeTruthy(); expect(guessCity(a, all)?.zone, a).toBe(guessCity(b, all)?.zone) }
  })
  test('угаданный город живёт по тем же часам', () => {
    for (const zone of new Set(all.flatMap(c => c.zone ?? []))) if (!(zone in OURS)) expect(guessCity(zone, all)?.zone, zone).toBe(zone)
  })
  test('чего не знаем, того не предлагаем', () => {
    for (const zone of ['UTC', 'Etc/GMT-6', '', undefined, 'Europe/Nowhere']) expect(guessCity(zone, all), zone).toBeNull()
    expect(guessCity('Europe/Berlin'), 'списка ещё нет').toBeNull()
  })
})
