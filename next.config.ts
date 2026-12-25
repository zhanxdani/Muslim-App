import type {NextConfig} from 'next'

/** Кыргызская сборка: те же страницы под /ky, слова берутся из src/i18n/ky.ts. */
const ky = process.env.SITE_LANG === 'ky'
export default {
  output: 'export', trailingSlash: true, reactStrictMode: true, distDir: process.env.OUT_DIR ?? 'out',
  ...(ky ? {basePath: '/ky', turbopack: {resolveAlias: {'@/i18n/ru': './src/i18n/ky.ts'}}} : {}),
  // одинаково на сервере сборки и в браузере
  env: {SITE_MODE: process.env.SITE_MODE || 'preview', SITE_LANG: ky ? 'ky' : 'ru'},
} satisfies NextConfig
