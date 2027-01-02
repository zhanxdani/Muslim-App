// Запас сайта на устройстве: раскладывает собранный сайт по пачкам и собирает sw.js, который ими пользуется.
import {buildSync} from 'esbuild'
import {createHash} from 'node:crypto'
import {globSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

/** Столько текста в одной пачке. Мельче: долго качать сотни файлов. Крупнее: при плохой связи пачка не успевает дойти. */
const PACK = 1_000_000
/** Эти буквы и картинки сайту не нужны или нужны только магазину приложений и значку. */
const SPARE = /-(vietnamese|math|symbols|devanagari)-|\.map$/

/** Номер сборки стоит в названии папки, которую делает Next. */
export function buildOf(dir: string) {
  const names = readdirSync(join(dir, '_next/static'), {withFileTypes: true}).filter(d => d.isDirectory() && d.name !== 'chunks' && d.name !== 'media').map(d => d.name)
  if (names.length !== 1 || !/^[0-9a-z]{8}$/.test(names[0]!)) throw new Error(`Непонятный номер сборки в ${dir}: ${names}`)
  return names[0]!
}

export function zapas(dir: string) {
  const build = buildOf(dir), base = readFileSync(join(dir, 'index.html'), 'utf8').match(/"((?:\/ky)?)\/_next\/static\//)![1]!
  const at = (f: string) => `${base}/${f}`, out = join(dir, 'zapas')
  rmSync(out, {recursive: true, force: true})
  mkdirSync(out)
  const all = globSync('**/*.{html,txt,json,svg,webmanifest}', {cwd: dir, exclude: ['ky/**', 'zapas/**', '_next/static/**', 'robots.txt']}).sort()
  // данные меняются редко, страницы с каждой сборкой: в разных пачках первые не приходится скачивать заново.
  // Разделы меню нужны при каждом переходе: они вместе, чтобы телефону не разбирать ради них десять пачек
  const kind = (f: string) => (f.endsWith('.json') ? 0 : f.endsWith('.txt') && f.split('/').length < 3 ? 1 : 2)
  const packs: [string, string[]][] = []
  for (const files of [0, 1, 2].map(k => all.filter(f => kind(f) === k))) {
    let pack: Record<string, string> = {}, size = 0
    const close = () => {
      if (!size) return
      const body = JSON.stringify(pack), name = `${createHash('sha256').update(body).digest('hex').slice(0, 16)}.json`
      writeFileSync(join(out, name), body)
      packs.push([name, Object.keys(pack)])
      pack = {}
      size = 0
    }
    for (const f of files) { const text = readFileSync(join(dir, f), 'utf8'); pack[at(f)] = text; size += Buffer.byteLength(text); if (size > PACK) close() }
    close()
  }
  const files = globSync('_next/static/**/*.{js,css,woff2}', {cwd: dir}).filter(f => !SPARE.test(f)).sort().map(at)
  writeFileSync(join(out, `list-${build}.json`), JSON.stringify({build, packs, files}))
  // по этому файлу кнопка «Проверить обновление» узнаёт, какая сборка на сайте
  writeFileSync(join(out, 'now.json'), JSON.stringify({build}))
  buildSync({entryPoints: ['sw/sw.ts'], outfile: join(dir, 'sw.js'), bundle: true, format: 'iife', platform: 'browser', target: ['safari15.4', 'chrome100'], minify: true, legalComments: 'none', define: {BUILD: JSON.stringify(build), BASE: JSON.stringify(base)}})
  return {build, packs: packs.length, files: files.length}
}
