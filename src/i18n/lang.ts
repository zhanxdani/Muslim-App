/** Язык сборки. Кыргызская сборка лежит под /ky и берёт слова из ky.ts (подмена в next.config.ts). */
export type Lang = 'ru' | 'ky'
export const LANGS: Lang[] = ['ru', 'ky']
export const LANG: Lang = process.env.SITE_LANG === 'ky' ? 'ky' : 'ru'
/** Приставка адресов страниц и файлов этой сборки. Адреса /api/ общие, к ним она не добавляется. */
export const baseOf = (lang: Lang) => (lang === 'ky' ? '/ky' : '')
export const BASE = baseOf(LANG)
