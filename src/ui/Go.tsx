'use client'
import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {useRef, type ComponentProps, type MouseEvent} from 'react'
import {depart, stay} from './move/trip'
import {samePage, type Way} from './way'

/** Куда нажали. С клавиатуры берётся середина кнопки. */
function pointOf(e: MouseEvent<HTMLElement>) {
  const box = e.currentTarget.getBoundingClientRect(), key = e.detail === 0
  return {x: Math.round(key ? box.left + box.width / 2 : e.clientX), y: Math.round(key ? box.top + box.height / 2 : e.clientY)}
}
/** Ссылка внутри сайта. Сначала закрывает прежнюю страницу, потом открывает новую. Сама знает, в какую сторону поедет экран; way нужен, только если это не так. */
export default function Go({href, way, onClick, ...rest}: Omit<ComponentProps<typeof Link>, 'href' | 'transitionTypes'> & {href: string; way?: Way}) {
  const from = usePathname() ?? href, passing = useRef(false)
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    // второе нажатие делаем сами, когда прежняя страница уже закрыта: его видит только эта ссылка
    if (passing.current) { passing.current = false; e.stopPropagation(); return }
    onClick?.(e)
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target) return
    if (samePage(from, href)) return stay()
    const link = e.currentTarget
    const open = () => { if (!link.isConnected) { location.assign(link.href); return } passing.current = true; link.click(); passing.current = false }
    if (depart(from, href, pointOf(e), open, way)) e.preventDefault()
  }
  return <Link href={href} onClick={click} {...rest} />
}
