import {CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes} from 'adhan'
import {countryOf} from './cities'
import type {DayTimes} from './next'

/** Чьим способом считать. auto: по стране выбранного города. */
export const METHODS = ['auto', 'kg', 'kz', 'mwl'] as const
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
 * mwl: Всемирная исламская лига, без поправок.
 */
const RULES: Record<How['method'], {fajr: number; isha: number; shift: Shift}> = {
  kz: {fajr: 15, isha: 15, shift: {fajr: 0, sunrise: -3, dhuhr: 3, asr: 3, maghrib: 4, isha: 0}},
  kg: {fajr: 18, isha: 16, shift: {fajr: 0, sunrise: -1, dhuhr: 0, asr: 2, maghrib: 7, isha: 0}},
  mwl: {fajr: 18, isha: 17, shift: {fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0}},
}
export const angles = (m: How['method']) => ({fajr: RULES[m].fajr, isha: RULES[m].isha})

/** Что на самом деле считать для этого города при таком выборе человека. */
export const howFor = (city: {id: number}, method: Method, asr: Asr): How => ({method: method === 'auto' ? countryOf(city) : method, asr})

/** Правило TwilightAngle менять нельзя: с правилом по умолчанию летом на севере ошибка доходит до 114 минут. */
export function calcDay(lat: number, lng: number, tz: number, date: string, how: How = {method: 'kz', asr: 'hanafi'}): DayTimes {
  const p = CalculationMethod.Other(), rule = RULES[how.method]
  p.fajrAngle = rule.fajr
  p.ishaAngle = rule.isha
  p.madhab = how.asr === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi
  p.highLatitudeRule = HighLatitudeRule.TwilightAngle
  p.adjustments = {...rule.shift}
  const [y, m, d] = date.split('-').map(Number)
  // adhan берёт из Date только число, месяц и год по часам устройства, поэтому дата собрана из частей
  const t = new PrayerTimes(new Coordinates(lat, lng), new Date(y!, m! - 1, d!), p)
  const at = (x: Date) => new Date(x.getTime() + tz * 36e5).toISOString().slice(11, 16)
  return {date, fajr: at(t.fajr), sunrise: at(t.sunrise), dhuhr: at(t.dhuhr), asr: at(t.asr), maghrib: at(t.maghrib), isha: at(t.isha)}
}
