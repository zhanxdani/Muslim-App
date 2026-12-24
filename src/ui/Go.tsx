'use client'
import Link from 'next/link'
import {usePathname} from 'next/navigation'
import type {ComponentProps, MouseEvent} from 'react'
import {wayOf, type Way} from './way'

let tapY = 0
/** Запоминает, куда нажали: оттуда раскроется урок и туда же свернётся. С клавиатуры берётся середина кнопки. */
function rememberTap(e: MouseEvent<HTMLElement>) {
  const box = e.currentTarget.getBoundingClientRect(), key = e.detail === 0
  const {style} = document.documentElement
  style.setProperty('--tap-x', `${Math.round(key ? box.left + box.width / 2 : e.clientX)}px`)
  tapY = Math.round(key ? box.top + box.height / 2 : e.clientY)
  style.setProperty('--tap-y', `${tapY}px`)
}
function leave(e: MouseEvent<HTMLElement>, to: Way) {
  const {dataset, style} = document.documentElement
  dataset.moved = '' // дальше солнце уже на небе, заново оно не встаёт
  if (to === 'in') rememberTap(e)
  // урок могли пролистать вниз: круг считается от его верхнего края
  if (to === 'out' && tapY) style.setProperty('--tap-y', `${tapY + Math.round(scrollY)}px`)
}
/** Ссылка внутри сайта. Сама знает, в какую сторону поедет экран; way нужен, только если это не так. */
export default function Go({href, way, onClick, ...rest}: Omit<ComponentProps<typeof Link>, 'href' | 'transitionTypes'> & {href: string; way?: Way}) {
  const from = usePathname() ?? href
  const to = way ?? wayOf(from, href)
  return <Link href={href} transitionTypes={[to]} onClick={e => { leave(e, to); onClick?.(e) }} {...rest} />
}
