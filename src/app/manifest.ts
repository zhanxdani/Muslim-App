import type {MetadataRoute} from 'next'
import {config} from '@/config'
import {BASE, LANG} from '@/i18n/lang'
import {t} from '@/i18n/ru'
export const dynamic = 'force-static'

const png = (name: string, size: number) => ({src: `${BASE}/icon-${name}.png`, sizes: `${size}x${size}`, type: 'image/png'})
/** Долгое нажатие на значок: то, что нужно быстро и каждый день. */
const shortcuts = ([['times', '/vremya/', t.times.title], ['prayer', '/namaz/', t.prayer.title], ['quran', '/koran/', t.nav.quran], ['dua', '/dua/', t.dua.title]] as const)
  .map(([id, url, name]) => ({name, url: BASE + url, icons: [png(id, 192)]}))
/** Картинки для окна установки. Их снимает scripts/app-pictures.ts с открытой сборки: непроверенных имамом текстов на них нет. */
const shot = (id: string, form_factor: 'narrow' | 'wide', label: string) => ({src: `${BASE}/app-${LANG}-${id}.jpg`, sizes: form_factor === 'wide' ? '1280x800' : '824x1784', type: 'image/jpeg', form_factor, label})

export default (): MetadataRoute.Manifest => ({
  // одно приложение на оба языка: при смене языка оно остаётся приложением, а не открывает браузер
  id: '/', scope: '/', start_url: `${BASE}/`, lang: LANG,
  name: config.name, short_name: config.name, description: config.description, display: 'standalone', background_color: '#eaf8fb', theme_color: '#0b7a84', categories: ['education', 'lifestyle'],
  icons: [png('192', 192), png('512', 512), {...png('maskable', 512), purpose: 'maskable'}],
  shortcuts,
  screenshots: [shot('times', 'narrow', t.times.title), shot('qibla', 'narrow', t.qibla.title), shot('me', 'narrow', t.profile.title), shot('wide', 'wide', t.times.title)],
})
