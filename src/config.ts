import type {Mode} from '@/content/load'
import {LANG, type Lang} from '@/i18n/lang'

/** Какая сборка: закрытая с черновиками или открытая. Опечатка останавливает сборку, чтобы черновики не вышли на открытый сайт. */
export function siteMode(value?: string): Mode {
  if (!value || value === 'preview') return 'preview'
  if (value === 'public') return 'public'
  throw new Error(`SITE_MODE бывает public или preview, а не «${value}»`)
}

/** Переводы смыслов Корана: оба с QuranEnc, без единой правки. */
export const QURANS: Record<Lang, {key: string; who: string; version: string; url: string}> = {
  ru: {key: 'russian_aboadel', who: 'Абу Адель', version: '1.0.0', url: 'https://quranenc.com/en/browse/russian_aboadel'},
  ky: {key: 'kyrgyz_hakimov', who: 'Шамсуддин Хакимов', version: '1.0.2', url: 'https://quranenc.com/en/browse/kyrgyz_hakimov'},
}
export const config = {
  name: 'Путь',
  description: LANG === 'ky' ? 'Ислам тууралуу сабактар башынан баштап, кадам-кадам намаз жана намаздын убактылары. Акысыз жана жарнамасыз.' : 'Уроки об исламе с самого начала, намаз по шагам и время намаза. Бесплатно и без рекламы.',
  mode: siteMode(process.env.SITE_MODE),
  /** Адрес для сообщений об ошибке. Пока пусто: кнопка копирует номер урока и карточки. */
  feedbackUrl: '',
  /** Откуда аяты и их перевод. Перевод утверждает имам. */
  quran: QURANS[LANG],
  /** Опыт за отметку намаза. Включать только после согласия имама. */
  prayerXp: false,
}
