import {BASE} from '@/i18n/lang'

/* Новые версии и работа без сети. Открытая страница сама узнаёт, что на сайте вышла новая версия, и решает, когда её показать:
   сразу, если человек только открыл приложение и ещё ничего не тронул, иначе со следующей страницей. Урок и намаз не прерываются.
   Запас для работы без сети собирает sw/sw.ts, страница лишь называет ему свою сборку. */

/** Номер этой сборки: время, когда её собрали. */
export const BUILD = process.env.BUILD ?? ''
/** Первый раз проверяем версию и просим собрать запас, когда страница спокойно открылась, мс. Дальше запас просим, пока он не полон. */
const SOON = 1_500, AGAIN = 30_000, HOUR = 3_600_000
/** Человек взялся за страницу. */
const TOUCH = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
const SAID = 'put.build'

/** Служба из sw.ts меняется редко и включается сама, но Chrome может потерять эту команду, если прежняя в тот миг чем-то занята. Повторяем, пока не включится. */
function follow(w: ServiceWorker | null) {
  const again = w && setInterval(() => {
    if (w.state === 'installed') w.postMessage({type: 'SKIP_WAITING'})
    else if (w.state === 'activated' || w.state === 'redundant') clearInterval(again!)
  }, 1_000)
}

export const newer = (build: unknown) => typeof build === 'string' && !!BUILD && parseInt(build, 36) > parseInt(BUILD, 36)
/** Какая сборка сейчас на сайте. */
export const onSite = async () => {
  const r = await fetch(`${BASE}/zapas/now.json`, {cache: 'no-store'})
  return r.status === 401 ? null : ((await r.json()) as {build: string}).build // null: доступ закончился, вместо ответа вход
}
let started = false

export function startUpdates() {
  if (started || process.env.NODE_ENV !== 'production') return
  started = true
  let fresh = '', touched = false
  const idle = () => !touched && document.visibilityState === 'visible' && !!document.querySelector('.shell') && sessionStorage.getItem(SAID) !== fresh
  /** Вышла новая версия: открываем страницу заново, ради одной сборки не больше раза. Без сети ответа нет, и страница зря не перезагружается. */
  const look = async () => {
    const build = await onSite().catch(() => null)
    if (!newer(build)) return
    fresh = build!
    if (!idle()) return
    sessionStorage.setItem(SAID, fresh)
    location.reload()
  }
  for (const e of TOUCH) addEventListener(e, () => { touched = true }, {passive: true, capture: true})
  // страница уже устарела: следующую берём целиком из новой версии, а не дорисовываем к старой
  document.addEventListener('click', e => {
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]')
    if (!fresh || !a || a.target || a.hasAttribute('download') || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.origin !== location.origin || a.pathname === location.pathname) return
    e.preventDefault()
    location.href = a.href
  }, {capture: true})
  const ask = startOffline(() => !!fresh)
  setTimeout(look, SOON) // при плохой связи страница могла прийти из запаса и быть старой
  setInterval(look, HOUR)
  addEventListener('online', () => { void look(); ask() })
  // приложение на экране «Домой» живёт неделями без перезагрузки: вернулись в него — смотрим, нет ли новой версии
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    touched = false
    void look()
    ask()
  })
}

/** Запас для работы без сети. Возвращает просьбу его пополнить. stale: страница устарела, её запас больше не нужен. */
function startOffline(stale: () => boolean) {
  if (!('serviceWorker' in navigator)) return () => {}
  const sw = navigator.serviceWorker
  let full = false, reg: ServiceWorkerRegistration | undefined
  const ask = () => { if (!full && !stale()) reg?.active?.postMessage({build: BUILD, fill: true}) }
  sw.addEventListener('message', e => {
    const said = (e.data ?? {}) as {build?: string; full?: boolean}
    if (said.build === BUILD && said.full) full = true
  })
  sw.addEventListener('controllerchange', () => setTimeout(ask, SOON))
  sw.controller?.postMessage({build: BUILD})
  sw.register(`${BASE}/sw.js`, {scope: `${BASE}/`, updateViaCache: 'none'}).then(r => {
    if (!r) return // некоторые браузеры с защитой от слежки подменяют эту возможность пустышкой
    reg = r
    follow(r.waiting)
    r.addEventListener('updatefound', () => follow(r.installing))
    void sw.ready.then(() => setTimeout(ask, SOON))
    setInterval(ask, AGAIN)
  }, () => { /* запрещено настройками: сайт работает как обычный */ })
  return ask
}
