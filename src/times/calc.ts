import {CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PolarCircleResolution, PrayerTimes} from 'adhan'
import {countryOf, type City} from './cities'
import type {DayTimes} from './next'
import {tzAt, type Zone} from './zone'

/** Чьим способом считать. auto: по стране выбранного города. */
export const METHODS = ['auto', 'kg', 'kz', 'ru', 'tr', 'sa', 'mid', 'mwl'] as const
export type Method = (typeof METHODS)[number]
/** Как считать аср: по ханафитскому мазхабу или по остальным. */
export const ASRS = ['hanafi', 'other'] as const
export type Asr = (typeof ASRS)[number]
export type How = {method: Exclude<Method, 'auto'>; asr: Asr}

type Shift = {fajr: number; sunrise: number; dhuhr: number; asr: number; maghrib: number; isha: number}
/**
 * Углы солнца для фаджра и иши и поправки в минутах.
 * kz: близко к расписанию ДУМК, запасной вариант, когда служба недоступна. Сверено с официальными таблицами 2026 года:
 *   фаджр и иша до 1 минуты на севере, остальное до 3 минут.
 * kg: близко к расписанию муфтията Кыргызстана. Сверено с muftiyat.kg по 48 местам (tests/fixtures/kg-official.json): всё до 2 минут.
 *   Магриб у муфтията стоит на 7 минут позже захода.
 * ru: близко к расписанию ДУМ Москвы и ДУМ РФ, tr: к расписанию Диянета, sa: к календарю Умм аль-Кура. mid: 15° и 15°, так близко к расписаниям Лондона, Парижа и Ташкента.
 *   Сверено с таблицами на разные дни года (tests/fixtures/world-official.json).
 * mwl: Всемирная исламская лига, без поправок.
 */
const RULES: Record<How['method'], {fajr: number; isha: number; shift: Shift}> = {
  kz: {fajr: 15, isha: 15, shift: {fajr: 0, sunrise: -3, dhuhr: 3, asr: 3, maghrib: 4, isha: 0}},
  kg: {fajr: 18, isha: 16, shift: {fajr: 0, sunrise: -1, dhuhr: 0, asr: 2, maghrib: 7, isha: 0}},
  ru: {fajr: 18, isha: 15, shift: {fajr: 0, sunrise: -5, dhuhr: 5, asr: 0, maghrib: 5, isha: 0}},
  tr: {fajr: 18, isha: 17, shift: {fajr: 0, sunrise: -7, dhuhr: 5, asr: 4, maghrib: 7, isha: 0}},
  sa: {fajr: 18.5, isha: 0, shift: {fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0}},
  mid: {fajr: 15, isha: 15, shift: {fajr: 0, sunrise: -3, dhuhr: 5, asr: 0, maghrib: 3, isha: 0}},
  mwl: {fajr: 18, isha: 17, shift: {fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0}},
}
export const angles = (m: How['method']) => ({fajr: RULES[m].fajr, isha: RULES[m].isha})
/** В Саудовской Аравии иша стоит через полтора часа после магриба, в рамадан через два. */
const AFTER = 90, AFTER_RAMADAN = 120
let moon: Intl.DateTimeFormat | null | undefined
function isRamadan(date: string) {
  if (moon === undefined) try { moon = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {timeZone: 'UTC', month: 'numeric'}) } catch { moon = null }
  return moon?.formatToParts(new Date(date)).find(p => p.type === 'month')?.value === '9'
}
const BY_LAND: Record<string, How['method']> = {kg: 'kg', kz: 'kz', ru: 'ru', tr: 'tr', sa: 'sa', gb: 'mid', fr: 'mid', uz: 'mid', us: 'mid', ca: 'mid'}
/** Способ страны, где стоит город. Где своего не знаем, берём Всемирную исламскую лигу. */
export const ownMethod = (city: Pick<City, 'id' | 'land'>): How['method'] => BY_LAND[countryOf(city)] ?? 'mwl'
/** Что сказать о дальних широтах: far, когда бывают дни без восхода, north, когда летом нет тёмной ночи. Северный способ расчёта мечети выбирают сами. */
export function farNote(lat: number, date: string): 'far' | 'north' | null {
  const month = Number(date.slice(5, 7)), summer = lat > 0 ? month > 4 && month < 9 : month > 10 || month < 3
  return isPolar(lat) ? 'far' : Math.abs(lat) > 48 && summer ? 'north' : null
}
/** За полярным кругом солнце не заходит или не встаёт неделями: время берётся по ближайшей широте, где день и ночь есть. */
export const isPolar = (lat: number) => Math.abs(lat) > 65.5

/** Что на самом деле считать для этого города при таком выборе человека. */
export const howFor = (city: Pick<City, 'id' | 'land'>, method: Method, asr: Asr): How => ({method: method === 'auto' ? ownMethod(city) : method, asr})

/** Правило TwilightAngle менять нельзя: с правилом по умолчанию летом на севере ошибка доходит до 114 минут. */
export function calcDay(lat: number, lng: number, zone: Zone, date: string, how: How = {method: 'kz', asr: 'hanafi'}): DayTimes {
  const p = CalculationMethod.Other(), rule = RULES[how.method]
  p.fajrAngle = rule.fajr
  p.ishaAngle = rule.isha
  if (how.method === 'sa') p.ishaInterval = isRamadan(date) ? AFTER_RAMADAN : AFTER
  p.madhab = how.asr === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi
  p.highLatitudeRule = HighLatitudeRule.TwilightAngle
  p.polarCircleResolution = PolarCircleResolution.AqrabBalad
  p.adjustments = {...rule.shift}
  const [year, m, d] = date.split('-').map(Number)
  // adhan берёт из Date только число, месяц и год по часам устройства, поэтому дата собрана из частей
  const count = (y: number) => new PrayerTimes(new Coordinates(y, lng), new Date(year!, m! - 1, d!), p)
  // аср библиотека считает по самому городу, и в полярную ночь он выпадает из дня. Тогда весь день берём чуть южнее
  let t = count(lat)
  for (let y = lat; isPolar(y) && !(t.asr > t.dhuhr && t.maghrib.getTime() - t.asr.getTime() > 6e4);) t = count(y -= Math.sign(lat) / 2)
  const at = (x: Date) => new Date(x.getTime() + tzAt(zone, x) * 36e5).toISOString().slice(11, 16)
  return {date, fajr: at(t.fajr), sunrise: at(t.sunrise), dhuhr: at(t.dhuhr), asr: at(t.asr), maghrib: at(t.maghrib), isha: at(t.isha)}
}
