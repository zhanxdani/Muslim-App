'use client'
import {usePathname} from 'next/navigation'
import {useEffect, useLayoutEffect, useRef} from 'react'

const here = () => location.pathname + location.search
/** Чтение Корана само открывается на нужном аяте. */
const OWN = /\/koran\/sura\/$/

/** Человек сам взялся за страницу: больше её не двигаем. */
const TOUCH = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

/** Возвращает страницу на место и держит там, пока сверху появляется то, что зависит от часов и расписания. */
function hold(y: number) {
  const put = () => scrollTo({top: y, behavior: 'instant'}), size = new ResizeObserver(put)
  const stop = () => { size.disconnect(); clearTimeout(timer); for (const e of TOUCH) removeEventListener(e, stop) }
  const timer = setTimeout(stop, 1500)
  for (const e of TOUCH) addEventListener(e, stop, {passive: true})
  put()
  size.observe(document.body)
  return stop
}
/**
 * «Назад» и «вперёд» возвращают туда же, где человек был. Сам браузер прокручивает сразу, пока на экране ещё старая,
 * часто короткая страница, и на медленном телефоне место теряется. Поэтому повторяем это, когда новая страница уже встала.
 */
export function BackInPlace() {
  const path = usePathname(), spots = useRef(new Map<string, number>()), now = useRef(''), back = useRef<string | null>(null)
  useLayoutEffect(() => {
    const to = back.current, y = to === null ? undefined : spots.current.get(to)
    now.current = here()
    back.current = null
    if (to === here() && y !== undefined && !OWN.test(location.pathname)) return hold(y)
  }, [path])
  useEffect(() => {
    // пока страница меняется, прокрутка принадлежит не ей: такое место не запоминаем
    const scrolled = () => { if (back.current === null && here() === now.current) spots.current.set(now.current, scrollY) }
    const popped = () => { if (location.pathname !== now.current.split('?')[0]) back.current = here(); else now.current = here() }
    addEventListener('scroll', scrolled, {passive: true})
    addEventListener('popstate', popped)
    return () => { removeEventListener('scroll', scrolled); removeEventListener('popstate', popped) }
  }, [])
  return null
}
