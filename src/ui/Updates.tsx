import {BASE} from '@/i18n/lang'

/* Работа без сети и новые версии. Новая версия ставится сама (sw/sw.ts). Здесь решается, когда показать её человеку:
   сразу, если он только открыл приложение и ещё ничего не тронул, иначе со следующей страницей. Урок и намаз не прерываются. */

/** Номер этой сборки: время, когда её собрали. */
export const BUILD = process.env.BUILD ?? ''
/** Запас просят докачать, пока он не полон, мс. Первый раз после того, как страница спокойно открылась. */
const SOON = 1_500, AGAIN = 30_000, HOUR = 3_600_000
/** Человек взялся за страницу. */
const TOUCH = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
const SAID = 'put.build'

/** Новая версия включается сама, но Chrome может потерять эту команду, если прежняя в тот миг чем-то занята. Повторяем, пока не включится. */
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

export function startOffline() {
  if (started || process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
  started = true
  const sw = navigator.serviceWorker
  let fresh = '', touched = false, full = false, reg: ServiceWorkerRegistration | undefined
  const ask = () => { if (!full) reg?.active?.postMessage('zapas') }
  const idle = () => !!fresh && !touched && document.visibilityState === 'visible' && !!document.querySelector('.shell') && sessionStorage.getItem(SAID) !== fresh
  /** Открыть страницу заново в новой версии, ради одной сборки не больше раза. Без сети снова пришла бы прежняя: сначала смотрим, есть ли связь. */
  const show = async () => {
    if (!idle() || !newer(await onSite().catch(() => null)) || !idle()) return
    sessionStorage.setItem(SAID, fresh)
    location.reload()
  }
  sw.addEventListener('message', e => {
    const {build, full: all} = (e.data ?? {}) as {build?: string; full?: boolean}
    if (newer(build)) { fresh = build!; void show() } else if (all) full = true
    // заговорил только что включившийся: запас у него ещё пуст
    if (all === undefined) { full = false; setTimeout(ask, SOON) }
  })
  for (const e of TOUCH) addEventListener(e, () => { touched = true }, {passive: true, capture: true})
  // страница уже устарела: следующую берём целиком из новой версии, а не дорисовываем к старой
  document.addEventListener('click', e => {
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]')
    if (!fresh || !a || a.target || a.hasAttribute('download') || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.origin !== location.origin || a.pathname === location.pathname) return
    e.preventDefault()
    location.href = a.href
  }, {capture: true})
  sw.register(`${BASE}/sw.js`, {scope: `${BASE}/`, updateViaCache: 'none'}).then(r => {
    if (!r) return // некоторые браузеры с защитой от слежки подменяют эту возможность пустышкой
    reg = r
    follow(r.waiting)
    r.addEventListener('updatefound', () => follow(r.installing))
    const check = () => { r.update().catch(() => {}) }
    void sw.ready.then(() => setTimeout(ask, SOON))
    setInterval(ask, AGAIN)
    setInterval(check, HOUR)
    addEventListener('online', ask)
    // приложение на экране «Домой» живёт неделями без перезагрузки: вернулись в него — смотрим, нет ли новой версии
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return
      touched = false
      void show()
      check()
      ask()
    })
  }, () => { /* запрещено настройками: сайт работает как обычный */ })
}
