'use client'
import {useLayoutEffect} from 'react'

/** Не даёт экрану погаснуть, пока страница открыта, а с on: пока он истина. Где браузер этого не умеет, ничего не делает. */
export function useWakeLock(on = true) {
  useLayoutEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null, left = false
    const ask = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const got = await navigator.wakeLock.request('screen')
        if (left) await got.release()
        else lock = got
      } catch { /* мало заряда или запрет: намаз всё равно можно листать */ }
    }
    void ask()
    document.addEventListener('visibilitychange', ask)
    return () => { left = true; document.removeEventListener('visibilitychange', ask); void lock?.release() }
  }, [on])
}
