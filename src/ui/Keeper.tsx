'use client'
import {useEffect} from 'react'
import {accountNow, sync, unsaved} from '@/account/account'
import {readAll, subscribe} from '@/progress/store'

const SOON = 1_500, LATER = 30_000, OFTEN = 120_000

/** Сам держит аккаунт в порядке: сразу после урока, при уходе со страницы и при возвращении. Каждую карточку урока на сервер не шлёт. */
export function Keeper() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined, last = 0
    const learned = () => { const {p} = readAll(); return [Object.keys(p.done).length, Object.keys(p.tests).length, Object.values(p.reviews).reduce((a, b) => a + b, 0)].join() }
    let was = learned()
    const go = () => { clearTimeout(timer); timer = undefined; last = Date.now(); if (accountNow()) void sync() }
    const changed = () => {
      if (!accountNow() || !unsaved()) return
      const now = learned(), big = now !== was
      was = now
      if (big) { clearTimeout(timer); timer = setTimeout(go, SOON) } else timer ??= setTimeout(go, LATER)
    }
    const look = () => { if (document.visibilityState === 'hidden' ? unsaved() : Date.now() - last > OFTEN) go() }
    go()
    const stop = subscribe(changed)
    document.addEventListener('visibilitychange', look)
    addEventListener('online', go)
    return () => { stop(); clearTimeout(timer); document.removeEventListener('visibilitychange', look); removeEventListener('online', go) }
  }, [])
  return null
}
