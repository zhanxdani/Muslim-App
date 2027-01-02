// После next build: npx tsx scripts/build-sw.ts <папка>. Кладёт весь сайт в запас на устройстве, чтобы он работал без сети.
import {generateSW} from 'workbox-build'

const dir = process.argv[2] ?? 'out'
const {count, size, warnings} = await generateSW({
  globDirectory: dir,
  globPatterns: ['**/*.{html,js,css,woff2,txt,svg,png,json,webmanifest}'],
  // начертания для языков, которых на сайте нет
  globIgnores: ['**/*-{vietnamese,math,symbols,devanagari}-*', 'robots.txt', 'sw.js', 'app-*.jpg', 'icon-{times,prayer,quran,dua}.png'],
  swDest: `${dir}/sw.js`,
  inlineWorkboxRuntime: true,
  sourcemap: false,
  // имена файлов сборки уже содержат отпечаток
  dontCacheBustURLsMatching: /_next\/static\//,
  ignoreURLParametersMatching: [/^_rsc$/, /^(s|a|iz|q)$/],
  cleanupOutdatedCaches: true,
  clientsClaim: true,
  // новая версия ждёт, пока человек сам нажмёт «Обновить»
  skipWaiting: false,
  maximumFileSizeToCacheInBytes: 3_000_000,
})
if (warnings.length) { console.error(warnings.join('\n')); process.exit(1) }
console.log(`Запас для работы без сети: ${count} файлов, ${(size / 1e6).toFixed(1)} МБ`)
