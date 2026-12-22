'use client'
import {useLayoutEffect} from 'react'

/** Не даёт экрану погаснуть, пока страница открыта. Где браузер этого не умеет, ничего не делает. */
export function useWakeLock() {
  useLayoutEffect(() => {
    if (!('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null, left = false
    const on = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const got = await navigator.wakeLock.request('screen')
        if (left) await got.release()
        else lock = got
      } catch { /* мало заряда или запрет: намаз всё равно можно листать */ }
    }
    void on()
    document.addEventListener('visibilitychange', on)
    return () => { left = true; document.removeEventListener('visibilitychange', on); void lock?.release() }
  }, [])
}
