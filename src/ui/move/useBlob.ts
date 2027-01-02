'use client'
import {useLayoutEffect, useRef, type RefObject} from 'react'
import {pour} from './liquid'

/** Капля под выбранным пунктом: сама встаёт под элемент с data-on и перетекает, когда выбор меняется. on: что выбрано. */
export function useBlob<T extends HTMLElement>(on: unknown): [box: RefObject<T | null>, blob: RefObject<HTMLElement | null>] {
  const box = useRef<T>(null), blob = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = blob.current, all = box.current
    if (!el || !all) return
    const seat = () => {
      const to = all.querySelector<HTMLElement>('[data-on]')
      el.toggleAttribute('data-none', !to)
      if (to) Object.assign(el.style, {left: `${to.offsetLeft}px`, top: `${to.offsetTop}px`, width: `${to.offsetWidth}px`, height: `${to.offsetHeight}px`})
      return !!to
    }
    const had = all.dataset.ready !== undefined && !el.hasAttribute('data-none'), from = el.getBoundingClientRect()
    el.getAnimations?.().forEach(a => a.cancel())
    if (seat() && had) pour(el, from, el.getBoundingClientRect())
    all.dataset.ready = '' // до этого выбранное закрашено само, из таблицы стилей
    if (typeof ResizeObserver === 'undefined') return
    let first = true
    const size = new ResizeObserver(() => { if (first) first = false; else seat() })
    size.observe(all)
    return () => size.disconnect()
  }, [on])
  return [box, blob]
}
