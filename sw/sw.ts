/* Стоит между сайтом и сетью. Правила простые:
   страница берётся из сети, поэтому всегда свежая; без сети или при еле живой связи — из запаса на устройстве.
   Запас пополняется потом, понемногу: оборвалось — продолжит с того же места, а до конца загрузки служит прежний.
   Номера сборки здесь нет, его называет открытая страница. Поэтому с новой версией сайта этот файл не меняется:
   если бы менялся, переход, совпавший с заменой, в Chrome иногда зависал бы. */
declare const self: ServiceWorkerGlobalScope
/** Папка языка: подставляет scripts/zapas.ts. */
declare const BASE: string

/** Список сборки. packs: имя пачки и страницы в ней; files: файлы программы, у них в имени отпечаток содержимого. */
type List = {build: string; packs: [string, string[]][]; files: string[]}
type Pack = Record<string, string>

const STORE = BASE ? 'zapas-ky' : 'zapas', FOLDER = `${BASE}/zapas/`, FULL = `${FOLDER}full`, HERE = `${FOLDER}here`, SLOW = 3_000, AT_ONCE = 3
const listOf = (build: string) => `${FOLDER}list-${build}.json`
const store = () => caches.open(STORE)
const pathOf = (r: Request) => new URL(r.url).pathname
/** До 2 января 2027 весь сайт лежал в таком запасе. */
const BEFORE = `workbox-precache-v2-${self.registration.scope}`

self.addEventListener('install', () => void self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(start()))
/** Страница называет свою сборку, а если запас неполон, просит его докачать. */
self.addEventListener('message', e => {
  const {source, data} = e, {type, build, fill: wanted} = (data ?? {}) as {type?: string; build?: string; fill?: boolean}
  if (type === 'SKIP_WAITING') void self.skipWaiting()
  if (!build) return
  here = build
  e.waitUntil((async () => {
    await (await store()).put(HERE, new Response(build))
    if (!wanted) return
    // страница, которая открывалась как раз при включении, осталась без нас: берём и её
    await self.clients.claim().catch(() => {})
    source?.postMessage({build, full: await fill(build)})
  })())
})
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url), path = url.pathname
  if (url.origin !== location.origin || !path.startsWith(`${BASE}/`) || (!BASE && path.startsWith('/ky/'))) return
  if (r.method !== 'GET' && r.method !== 'HEAD') return
  if (path.startsWith('/api/') || path.startsWith(FOLDER) || path === `${BASE}/sw.js`) return
  if (r.mode === 'navigate') e.respondWith(page(r, path))
  else if (path.startsWith(`${BASE}/_next/static/`)) e.respondWith(program(r, path))
  else e.respondWith(part(r, path))
})

async function start() {
  const first = !(await caches.has(STORE)) && (await caches.has(BEFORE))
  await store()
  await self.clients.claim()
  // страницы прежнего сайта о новых версиях не узнают: один раз открываем их заново. Только экраны с меню: урок и намаз не прерываем.
  // Ждать здесь открытия нельзя: страница сама ждёт, пока мы включимся, и обе зависли бы навсегда
  if (first) for (const c of await self.clients.matchAll({type: 'window'})) if (/^(\/ky)?\/((?!povtorenie|start|akkaunt)[^/]+\/)?$/.test(new URL(c.url).pathname)) void c.navigate(c.url).catch(() => null)
}

/** Сборка открытой страницы. Пусто: страница пришла из сети и ещё не назвалась. */
let here: string | undefined
const whose = async () => (here ??= (await (await (await store()).match(HERE))?.text()) ?? '')

/** Страница: сеть, а если она молчит три секунды или её нет, то запас. */
async function page(r: Request, path: string) {
  const net = fetch(r)
  let timer = 0
  const kept = async () => { const at = await place(path), got = await stored(path); return got && {got, build: at?.build ?? ''} }
  const fresh = net.then(got => { if (got.status >= 500) throw new Error('сайт сломан'); return {got, build: ''} })
  const late = new Promise<void>(done => { timer = setTimeout(done, SLOW) }).then(kept).then(x => x ?? fresh)
  const x = await Promise.race([fresh, late]).catch(kept)
  clearTimeout(timer)
  here = x?.build ?? ''
  return x?.got ?? net
}
/** Файлы страниц и данные: из запаса той же сборки, что и открытая страница, там они неизменны. */
async function part(r: Request, path: string) {
  // перед переходом Next одним вопросом без ответа узнаёт, есть ли страница
  const have = r.method === 'HEAD' ? async (build?: string) => ((await place(path, build)) ? new Response() : undefined) : (build?: string) => stored(path, build)
  return (await have(await whose())) ?? fetch(r).catch(async e => { const old = await have(); if (old) return old; throw e })
}
/** Файлы программы никогда не меняются: один раз скачали, и хватит. */
async function program(r: Request, path: string) {
  const c = await store(), have = (await c.match(path)) ?? (await earlier(path))
  if (have) return have
  const got = await fetch(r)
  if (got.ok && r.method === 'GET') void c.put(path, got.clone()).catch(() => {})
  return got
}

/* Что лежит в запасе */

const TYPES: Record<string, string> = {html: 'text/html', txt: 'text/plain', json: 'application/json', svg: 'image/svg+xml', webmanifest: 'application/manifest+json'}
const fileOf = (path: string) => (path.endsWith('/') ? `${path}index.html` : path)
/** Пачка, в которой лежит файл: сначала новой сборки, потом прежних. build: только из этой. */
async function place(path: string, build?: string) {
  const file = fileOf(path), c = await store()
  for (const list of await lists(c)) {
    if (build !== undefined && build !== list.build) continue
    const name = list.packs.find(([, files]) => files.includes(file))?.[0]
    if (name && (opened.has(name) || (await c.match(FOLDER + name)))) return {name, build: list.build}
  }
}
async function stored(path: string, build?: string): Promise<Response | undefined> {
  const file = fileOf(path), at = await place(path, build), text = at && (await open(await store(), at.name))?.[file]
  if (text === undefined) return build === undefined ? earlier(file) : undefined
  return new Response(text, {headers: {'content-type': `${TYPES[file.split('.').at(-1)!] ?? 'text/plain'}; charset=utf-8`}})
}
const earlier = async (file: string) => ((await caches.has(BEFORE)) ? (await caches.open(BEFORE)).match(file, {ignoreSearch: true}) : undefined)

/** Списки сборок, новые впереди. Запоминаются, пока в запасе не сменились. */
let known: Promise<List[]> | null = null
const lists = (c: Cache) => (known ??= (async () => {
  const names = (await c.keys()).filter(r => pathOf(r).startsWith(`${FOLDER}list-`))
  const all = await Promise.all(names.map(async r => (await c.match(r))?.json() as Promise<List> | undefined))
  return all.filter(l => !!l).sort((a, b) => parseInt(b.build, 36) - parseInt(a.build, 36))
})())
/** Пачка разбирается долго, а страница просит из неё сразу несколько файлов. */
const opened = new Map<string, Promise<Pack | undefined>>()
function open(c: Cache, name: string) {
  const was = opened.get(name)
  if (was) return was
  const pack = c.match(FOLDER + name).then(r => r?.json() as Promise<Pack> | undefined).catch(() => undefined)
  opened.set(name, pack)
  void pack.then(p => { if (!p) opened.delete(name) })
  if (opened.size > 4) opened.delete(opened.keys().next().value!)
  return pack
}

/* Как запас пополняется */

const busy = new Map<string, Promise<boolean>>()
function fill(build: string) {
  const was = busy.get(build)
  if (was) return was
  const now = load(build).catch(() => false).finally(() => busy.delete(build))
  busy.set(build, now)
  return now
}
/** true: весь сайт этой сборки на устройстве. */
async function load(build: string) {
  const c = await store(), mine = listOf(build)
  if ((await (await c.match(FULL))?.text()) === build) return true
  if (!(await c.match(mine)) && !(await take(c, mine))) return false
  known = null
  const now = (await lists(c)).find(l => l.build === build)!
  const need = [mine, ...now.packs.map(([name]) => FOLDER + name), ...now.files], have = new Set((await c.keys()).map(pathOf)), left = need.filter(f => !have.has(f))
  let fine = true
  await Promise.all(Array.from({length: AT_ONCE}, async () => { while (fine && left.length) if (!(await take(c, left.shift()!))) fine = false }))
  if (!fine) return false
  await c.put(FULL, new Response(build))
  await tidy(c, build, need)
  return true
}
async function take(c: Cache, file: string) {
  try {
    // пачку хранит запас, второй раз в памяти браузера она не нужна
    const got = await fetch(file, {cache: file.startsWith(FOLDER) ? 'no-store' : 'default', priority: 'low'})
    // вместо файла могла прийти страница входа или «не найдено»
    if (!got.ok || got.redirected || (file.startsWith(FOLDER) && !got.headers.get('content-type')?.includes('json'))) return false
    await c.put(file, got)
    return true
  } catch { return false }
}
/** Новое на месте, прежнее не нужно. Файлы программы одной прошлой сборки остаются: её страница ещё может быть открыта. */
async function tidy(c: Cache, build: string, need: string[]) {
  const all = await c.keys()
  known = null
  const [newest, ...rest] = await lists(c), last = rest[0]
  if (newest?.build !== build) return // пока качали, вышла сборка ещё новее: убирать будет она
  const keep = new Set([FULL, HERE, ...need, ...(last ? [listOf(last.build), ...last.files] : [])])
  for (const r of all) if (!keep.has(pathOf(r))) await c.delete(r)
  known = null
  await caches.delete(BEFORE)
}
