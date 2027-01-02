import {cpSync, globSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs'
import {createServer} from 'node:http'
import type {AddressInfo} from 'node:net'
import {tmpdir} from 'node:os'
import {join, relative} from 'node:path'
import {expect, type Page} from '@playwright/test'
import handler from 'serve-handler'
import {buildOf, zapas} from '../../scripts/zapas'

/** Собранный сайт, на котором можно выложить новую версию и оборвать загрузку любых файлов. */
export function site(first: string) {
  const s = {dir: first, asked: [] as string[], broken: (_path: string) => false, base: '', close: () => { server.close(); server.closeAllConnections() }}
  const server = createServer((q, r) => {
    const path = decodeURI(q.url!.split('?')[0]!)
    s.asked.push(path)
    if (s.broken(path)) return void r.destroy()
    return handler(q, r, {public: s.dir, trailingSlash: true, cleanUrls: true, headers: [{source: '**', headers: [{key: 'Cache-Control', value: 'no-cache'}]}]})
  }).listen(0)
  s.base = `http://localhost:${(server.address() as AddressInfo).port}`
  return s
}
const copy = () => {
  const dir = mkdtempSync(join(tmpdir(), 'put-'))
  cpSync('out', dir, {recursive: true, filter: f => !/^out\/(ky|zapas)(\/|$)/.test(f)})
  return dir
}
const texts = (dir: string) => globSync(`${dir}/**/*.{html,txt,js,css,json}`)
/** Та же сборка, но выложенная на час позже: у неё свой номер, и всё, где он записан, зовётся иначе. На <html> стоит метка. */
export async function later(mark: string) {
  const dir = copy(), was = buildOf(dir), now = (parseInt(was, 36) + 3_600_000).toString(36)
  const moved = globSync(`${dir}/_next/static/chunks/**/*.js`).filter(f => readFileSync(f, 'utf8').includes(was)).map(f => relative(dir, f).split('/').at(-1)!)
  for (const f of texts(dir)) {
    const old = readFileSync(f, 'utf8')
    let s = old.replaceAll(was, now)
    for (const name of moved) s = s.replaceAll(name, `v2${name}`)
    if (f.endsWith('.html')) s = s.replace('<html ', `<html data-version="${mark}" `)
    if (s !== old) writeFileSync(f, s)
  }
  for (const f of globSync(`${dir}/_next/static/chunks/**/*.js`)) { const name = f.split('/').at(-1)!; if (moved.includes(name)) renameSync(f, join(f, '..', `v2${name}`)) }
  renameSync(join(dir, '_next/static', was), join(dir, '_next/static', now))
  await zapas(dir)
  return dir
}
/** Сайт, каким он стоял на телефонах до 2 января 2027: всё лежит в запасе, и без кнопки «Обновить» новое не показывается. */
export function before() {
  const dir = copy()
  for (const f of globSync(`${dir}/**/*.html`)) writeFileSync(f, readFileSync(f, 'utf8').replace('<html ', '<html data-version="old" '))
  // страницы тех дней не слышали слов новой версии и сами не перезагружались
  const ears = globSync(`${dir}/_next/static/chunks/**/*.js`).filter(f => readFileSync(f, 'utf8').includes(buildOf(dir)))
  for (const f of ears) { const s = readFileSync(f, 'utf8'), deaf = s.replaceAll('zapas/now.json', 'zapas/none.json'); if (deaf === s) throw new Error('Страница слушает новую версию по-другому'); writeFileSync(f, deaf) }
  const files = ['index.html', 'namaz/index.html', 'urok/purity-02/index.html', ...globSync('_next/static/**/*.{js,css}', {cwd: dir})]
  writeFileSync(join(dir, 'sw.js'), `
    const NAME = 'workbox-precache-v2-' + registration.scope
    addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => Promise.all(${JSON.stringify(files)}.map(async f => { const r = await fetch('/' + f); return c.put('/' + f + (f.startsWith('_next') ? '' : '?__WB_REVISION__=1'), new Response(await r.blob(), {headers: r.headers})) })))))
    addEventListener('activate', e => e.waitUntil(clients.claim()))
    addEventListener('message', e => e.data?.type === 'SKIP_WAITING' && skipWaiting())
    addEventListener('fetch', e => { const p = new URL(e.request.url).pathname; if (e.request.method === 'GET') e.respondWith(caches.open(NAME).then(c => c.match(p.endsWith('/') ? p + 'index.html' : p, {ignoreSearch: true})).then(r => r ?? fetch(e.request))) })`)
  return dir
}
export const drop = (...dirs: string[]) => dirs.forEach(d => rmSync(d, {recursive: true, force: true}))

/** Весь сайт той сборки, что сейчас выложена, лежит на устройстве. */
export const stored = (page: Page, base = '') => expect.poll(() => page.evaluate(async base => {
  const full = await caches.match(`${base}/zapas/full`)
  return !!full && ((await (await fetch(`${base}/zapas/now.json`, {cache: 'no-store'})).json()) as {build: string}).build === (await full.text())
}, base).catch(() => false), {timeout: 45_000, intervals: [200]}).toBe(true)
