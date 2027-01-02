// Готовит .vercel/output: собранный закрытый сайт из out/, аккаунты в /api/account, цену золота в /api/price и вход по коду перед всем этим.
// Формат: https://vercel.com/docs/build-output-api
import {cpSync, existsSync, mkdirSync, rmSync, writeFileSync} from 'node:fs'
import {buildSync} from 'esbuild'

const OUT = '.vercel/output', GATE = `${OUT}/functions/_middleware.func`, APIS = {account: 'gate/api.ts', price: 'gate/api-price.ts', 'times-kg': 'gate/api-times-kg.ts', access: 'gate/api-access.ts', telegram: 'gate/api-telegram.ts'}
if (!existsSync('out/index.html') || !existsSync('out/ky/index.html')) throw new Error('Сначала npm run build')
rmSync(OUT, {recursive: true, force: true})
mkdirSync(GATE, {recursive: true})
cpSync('out', `${OUT}/static`, {recursive: true})
buildSync({entryPoints: ['gate/middleware.ts'], outfile: `${GATE}/index.js`, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', minify: true})
for (const [name, entry] of Object.entries(APIS)) {
  const API = `${OUT}/functions/api/${name}.func`
  mkdirSync(API, {recursive: true})
  buildSync({entryPoints: [entry], outfile: `${API}/index.cjs`, bundle: true, format: 'cjs', platform: 'node', target: 'node22', minify: true, footer: {js: 'module.exports=module.exports.default'}})
  writeFileSync(`${API}/.vc-config.json`, JSON.stringify({runtime: 'nodejs22.x', handler: 'index.cjs', launcherType: 'Nodejs', shouldAddHelpers: false, maxDuration: 15, regions: ['fra1']}))
}
writeFileSync(`${GATE}/.vc-config.json`, JSON.stringify({runtime: 'edge', entrypoint: 'index.js'}))
writeFileSync(`${OUT}/config.json`, JSON.stringify({
  version: 3,
  routes: [
    {src: '/.*', middlewarePath: '_middleware', continue: true},
    {src: '^/api/(account|price|times-kg|access|telegram)/?$', dest: '/api/$1'},
    // обратная косая в адресе для браузера то же, что //: с ней отсюда можно было бы увести на чужой сайт
    {src: '^/((?:[^/\\\\]+/)*[^/\\\\.]+)$', headers: {Location: '/$1/'}, status: 308},
    // файлы программы носят в имени отпечаток содержимого и не меняются: браузер держит их у себя и не спрашивает заново при каждом переходе.
    // private: общим хранилищам по пути их отдавать нельзя, сайт закрыт кодом
    {src: '^/(ky/)?(_next/static/.*|zapas/[0-9a-f]{16}\\.json)$', headers: {'Cache-Control': 'private, max-age=31536000, immutable'}, continue: true},
    {handle: 'filesystem'},
    // у кыргызской сборки своя страница «не найдено»
    {src: '^/ky(/.*)?$', dest: '/ky/404.html', status: 404},
    {src: '/.*', dest: '/404.html', status: 404},
  ],
}, null, 2))
console.log('Готово к выкладке: .vercel/output')
