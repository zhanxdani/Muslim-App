import {CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes} from 'adhan'
import type {DayTimes} from './next'

/**
 * Расчёт, близкий к расписанию ДУМК: запасной вариант, когда служба недоступна.
 * Сверено с официальными таблицами 2026 года: фаджр и иша до 1 минуты на севере, остальное до 3 минут.
 * Правило TwilightAngle менять нельзя: с правилом по умолчанию летом на севере ошибка доходит до 114 минут.
 */
export function calcDay(lat: number, lng: number, tz: number, date: string): DayTimes {
  const p = CalculationMethod.Other()
  p.fajrAngle = 15
  p.ishaAngle = 15
  p.madhab = Madhab.Hanafi
  p.highLatitudeRule = HighLatitudeRule.TwilightAngle
  p.adjustments = {fajr: 0, sunrise: -3, dhuhr: 3, asr: 3, maghrib: 4, isha: 0}
  const [y, m, d] = date.split('-').map(Number)
  // adhan берёт из Date только число, месяц и год по часам устройства, поэтому дата собрана из частей
  const t = new PrayerTimes(new Coordinates(lat, lng), new Date(y!, m! - 1, d!), p)
  const at = (x: Date) => new Date(x.getTime() + tz * 36e5).toISOString().slice(11, 16)
  return {date, fajr: at(t.fajr), sunrise: at(t.sunrise), dhuhr: at(t.dhuhr), asr: at(t.asr), maghrib: at(t.maghrib), isha: at(t.isha)}
}
