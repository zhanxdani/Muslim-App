'use client'
import {useSyncExternalStore} from 'react'
import {BASE} from '@/i18n/lang'
import {t} from '@/i18n/ru'

/* Работа без сети. Новая версия ставится рядом и ждёт: сама страница никогда не перезагружается. */
let waiting: ServiceWorker | null = null, started = false
const listeners = new Set<() => void>()
const tell = (w: ServiceWorker | null) => { waiting = w; listeners.forEach(f => f()) }

export function startOffline() {
  if (started || process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
  started = true
  navigator.serviceWorker.register(`${BASE}/sw.js`, {scope: `${BASE}/`}).then(reg => {
    if (!reg) return // некоторые браузеры с защитой от слежки подменяют эту возможность пустышкой
    const look = () => { if (reg.waiting && navigator.serviceWorker.controller) tell(reg.waiting) }
    look()
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', look))
    // приложение на экране «Домой» может жить неделями без перезагрузки
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}) })
  }, () => { /* запрещено настройками: сайт работает как обычный */ })
}
function subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f) } }
/** Полсекунды без загрузок, но не дольше трёх секунд. Если дать команду во время загрузки, Chrome может её потерять. */
const quiet = () => new Promise<void>(done => {
  const finish = () => { seen.disconnect(); clearTimeout(pause); clearTimeout(limit); done() }
  const seen = new PerformanceObserver(() => { clearTimeout(pause); pause = setTimeout(finish, 500) })
  let pause = setTimeout(finish, 500)
  const limit = setTimeout(finish, 3_000)
  seen.observe({type: 'resource'})
})
async function update() {
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {once: true})
  await quiet()
  waiting?.postMessage({type: 'SKIP_WAITING'})
}
/** Только на экранах с меню: урок и намаз не прерываем. */
export function UpdateBar() {
  const ready = useSyncExternalStore(subscribe, () => !!waiting, () => false)
  return <div role="status">{ready && <div className="update"><span>{t.update.text}</span><button type="button" className="btn quiet" onClick={update}>{t.update.button}</button></div>}</div>
}
