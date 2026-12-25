import type {MetadataRoute} from 'next'
import {config} from '@/config'
import {BASE, LANG} from '@/i18n/lang'
export const dynamic = 'force-static'
export default (): MetadataRoute.Manifest => ({
  name: config.name, short_name: config.name, description: config.description, lang: LANG, start_url: `${BASE}/`, scope: `${BASE}/`, display: 'standalone', background_color: '#eaf8fb', theme_color: '#0b7a84',
  icons: [{src: BASE + '/icon-192.png', sizes: '192x192', type: 'image/png'}, {src: BASE + '/icon-512.png', sizes: '512x512', type: 'image/png'}, {src: BASE + '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'}],
})
