import type {NextConfig} from 'next'

/** Кыргызская сборка: те же страницы под /ky, слова берутся из src/i18n/ky.ts. */
const ky = process.env.SITE_LANG === 'ky'
/** Номер сборки: время, когда её собрали. По нему открытая страница понимает, что на сайте есть более новая. */
const build = (process.env.BUILD ??= Date.now().toString(36))
export default {
  output: 'export', trailingSlash: true, reactStrictMode: true, distDir: process.env.OUT_DIR ?? 'out', generateBuildId: () => build,
  ...(ky ? {basePath: '/ky', turbopack: {resolveAlias: {'@/i18n/ru': './src/i18n/ky.ts'}}} : {}),
  // одинаково на сервере сборки и в браузере
  env: {SITE_MODE: process.env.SITE_MODE || 'preview', SITE_LANG: ky ? 'ky' : 'ru', BUILD: build},
} satisfies NextConfig
