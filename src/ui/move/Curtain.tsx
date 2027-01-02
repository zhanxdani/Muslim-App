'use client'
import {usePathname} from 'next/navigation'
import {useEffect, useLayoutEffect, useRef} from 'react'
import {Hills} from '../scene/Land'
import {arrive, byBrowser, clean} from './trip'

/** Место касания внутри кнопки: оттуда по ней расходится свет. */
function touch(e: PointerEvent) {
  const el = (e.target as Element | null)?.closest?.<HTMLElement>('.btn,.opt,.dock a')
  if (!el) return
  const box = el.getBoundingClientRect()
  el.style.setProperty('--px', `${Math.round(e.clientX - box.left)}px`)
  el.style.setProperty('--py', `${Math.round(e.clientY - box.top)}px`)
}
const nothing = () => {}

/** Плёнки перехода. Лежат в общей раскладке и живут дольше страниц: прежняя уходит под них, новая из-под них появляется.
   В небесной плёнке те же горы и светило, что и вверху почти каждой страницы: при переходе верх экрана стоит на месте. */
export function Curtain() {
  const path = usePathname(), was = useRef(path)
  useLayoutEffect(() => {
    if (was.current === path) return
    was.current = path
    arrive()
  }, [path])
  useEffect(() => {
    const shown = (e: PageTransitionEvent) => { if (e.persisted) clean() }
    addEventListener('popstate', byBrowser)
    addEventListener('pageshow', shown)
    addEventListener('pointerdown', touch, {passive: true})
    document.addEventListener('touchstart', nothing, {passive: true}) // без этого Safari на iPhone не показывает нажатое состояние кнопок
    return () => { removeEventListener('popstate', byBrowser); removeEventListener('pageshow', shown); removeEventListener('pointerdown', touch); document.removeEventListener('touchstart', nothing) }
  }, [])
  return (
    <>
      <div className="mist" aria-hidden="true"><div className="sky top"><div className="back"><span className="orb" /><Hills /></div></div></div>
      <i className="bloom" aria-hidden="true" />
    </>
  )
}
