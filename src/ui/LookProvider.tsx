'use client'
import {useSyncExternalStore} from 'react'

export type Look = 'playful' | 'calm'
const KEY = 'put.v1'
const listeners = new Set<() => void>()
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }
const current = () => (document.documentElement.dataset.look as Look | undefined) ?? 'playful'

/** Ставит вид до первой отрисовки, чтобы экран не мигал. */
export const lookScript = `try{var p=JSON.parse(localStorage.getItem('${KEY}'))||{};if(p.look==='calm')document.documentElement.dataset.look='calm'}catch(e){}`

export function useLook(): [Look, (l: Look) => void] {
  const look = useSyncExternalStore(subscribe, current, () => 'playful' as const)
  return [look, l => {
    document.documentElement.dataset.look = l
    try { localStorage.setItem(KEY, JSON.stringify({...JSON.parse(localStorage.getItem(KEY) ?? '{}'), look: l})) } catch { /* хранилище запрещено: вид живёт до закрытия вкладки */ }
    listeners.forEach(f => f())
  }]
}
