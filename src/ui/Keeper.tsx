'use client'
import {useEffect} from 'react'
import {accountNow, sync, unsaved} from '@/account/account'
import {readAll, subscribe} from '@/progress/store'

const SOON = 1_500, LATER = 60_000, PLACE = 300_000, OFTEN = 120_000

/** Сам держит аккаунт в порядке: сразу после урока, при уходе со страницы и при возвращении. Место в уроке или в Коране шлёт не чаще раза в пять минут: число записей в хранилище ограничено. */
export function Keeper() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined, due = Infinity, last = 0
    const learned = () => { const {p} = readAll(); return [Object.keys(p.done).length, Object.keys(p.tests).length, Object.values(p.reviews).reduce((a, b) => a + b, 0)].join() }
    let was = learned()
    const go = () => { clearTimeout(timer); due = Infinity; last = Date.now(); if (accountNow()) void sync() }
    const changed = () => {
      const what = accountNow() && unsaved()
      if (!what) return
      const now = learned(), big = now !== was
      was = now
      const wait = big ? SOON : what === 'all' ? LATER : PLACE
      if (big || Date.now() + wait < due) { clearTimeout(timer); due = Date.now() + wait; timer = setTimeout(go, wait) }
    }
    const look = () => {
      const what = unsaved(), leaving = document.visibilityState === 'hidden'
      if (leaving && what === 'all') go()
      else if ((!leaving || what) && Date.now() - last > (what === 'place' ? PLACE : OFTEN)) go()
    }
    go()
    const stop = subscribe(changed)
    document.addEventListener('visibilitychange', look)
    addEventListener('online', go)
    return () => { stop(); clearTimeout(timer); document.removeEventListener('visibilitychange', look); removeEventListener('online', go) }
  }, [])
  return null
}
