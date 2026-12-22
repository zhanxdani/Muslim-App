'use client'
import {useSyncExternalStore} from 'react'
import {localDay} from './streak'

function watch(f: () => void) {
  const timer = setInterval(f, 30_000)
  document.addEventListener('visibilitychange', f)
  return () => { clearInterval(timer); document.removeEventListener('visibilitychange', f) }
}
/** Сегодняшняя дата. Меняется сама, даже если вкладка пролежала открытой до утра. null, пока страница собрана заранее. */
export const useToday = () => useSyncExternalStore(watch, () => localDay(), () => null)
