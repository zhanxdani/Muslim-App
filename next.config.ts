import type {NextConfig} from 'next'
export default {
  output: 'export', trailingSlash: true, reactStrictMode: true, distDir: process.env.OUT_DIR ?? 'out',
  // одинаково на сервере сборки и в браузере
  env: {SITE_MODE: process.env.SITE_MODE === 'public' ? 'public' : 'preview'},
} satisfies NextConfig
