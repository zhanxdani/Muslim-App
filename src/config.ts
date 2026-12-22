import type {Mode} from '@/content/load'

export const config = {
  name: 'Путь',
  description: 'Уроки об исламе с самого начала, намаз по шагам и время намаза. Бесплатно и без рекламы.',
  mode: (process.env.SITE_MODE === 'public' ? 'public' : 'preview') as Mode,
  /** Адрес для сообщений об ошибке. Пока пусто: кнопка копирует номер урока и карточки. */
  feedbackUrl: '',
  /** Откуда аяты и их перевод. Перевод утверждает имам. */
  quran: {key: 'russian_aboadel', who: 'Абу Адель', version: '1.0.0', url: 'https://quranenc.com/en/browse/russian_aboadel'},
  /** Опыт за отметку намаза. Включать только после согласия имама. */
  prayerXp: false,
}
