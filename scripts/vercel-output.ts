// Готовит .vercel/output: собранный закрытый сайт из out/ и вход по коду перед ним.
// Формат: https://vercel.com/docs/build-output-api
import {cpSync, existsSync, mkdirSync, rmSync, writeFileSync} from 'node:fs'
import {buildSync} from 'esbuild'

const OUT = '.vercel/output', GATE = `${OUT}/functions/_middleware.func`
if (!existsSync('out/index.html')) throw new Error('Сначала npm run build')
rmSync(OUT, {recursive: true, force: true})
mkdirSync(GATE, {recursive: true})
cpSync('out', `${OUT}/static`, {recursive: true})
buildSync({entryPoints: ['gate/middleware.ts'], outfile: `${GATE}/index.js`, bundle: true, format: 'esm', target: 'es2022', minify: true})
writeFileSync(`${GATE}/.vc-config.json`, JSON.stringify({runtime: 'edge', entrypoint: 'index.js'}))
writeFileSync(`${OUT}/config.json`, JSON.stringify({
  version: 3,
  routes: [
    {src: '/.*', middlewarePath: '_middleware', continue: true},
    {src: '^/((?:[^/]+/)*[^/.]+)$', headers: {Location: '/$1/'}, status: 308},
    {handle: 'filesystem'},
    {src: '/.*', dest: '/404.html', status: 404},
  ],
}, null, 2))
console.log('Готово к выкладке: .vercel/output')
