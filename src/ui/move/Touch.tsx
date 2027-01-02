'use client'
import {usePathname} from 'next/navigation'
import {useEffect, useLayoutEffect, useRef} from 'react'
import {letters} from './letters'

/** Место касания внутри кнопки: оттуда по ней расходится свет. */
function touch(e: PointerEvent) {
  const el = (e.target as Element | null)?.closest?.<HTMLElement>('.btn,.opt,.dock a')
  if (!el) return
  const box = el.getBoundingClientRect()
  el.style.setProperty('--px', `${Math.round(e.clientX - box.left)}px`)
  el.style.setProperty('--py', `${Math.round(e.clientY - box.top)}px`)
}
const nothing = () => {}

/** Прежняя страница так и не сменилась (нет связи): оживает, мс. */
const GIVE_UP = 6000
/** Облака, звёзды и барс движутся бесконечно. Пока собирается новая страница, прежняя замирает: иначе телефон между делом рисует её заново, и она висит на экране в два-три раза дольше. */
function rest() {
  const moving = (document.getAnimations?.() ?? []).filter(a => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity)
  moving.forEach(a => a.pause())
  return () => moving.forEach(a => { if ((a.effect as KeyframeEffect | null)?.target?.isConnected) a.play() })
}
/** Ссылка на другую страницу сайта, по которой просто нажали. */
function leads(e: globalThis.MouseEvent) {
  const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]')
  return !!a && !a.target && !e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && a.origin === location.origin && a.pathname !== location.pathname
}

/** Отклик кнопок на палец. Сами страницы сменяются сразу, без анимаций: любая плёнка поверх новой страницы выглядит остатком прежней. */
export function Touch() {
  const path = usePathname(), first = useRef(path), wake = useRef(nothing), late = useRef(0)
  // солнце встаёт, только когда сайт открыли: на следующих страницах оно уже на небе. Touch стоит в раскладке первым, поэтому отметка успевает раньше, чем новая страница посчитает свои стили
  useLayoutEffect(() => {
    clearTimeout(late.current)
    wake.current = nothing
    if (path !== first.current) document.documentElement.dataset.moved = ''
  }, [path])
  useEffect(letters, [])
  useEffect(() => {
    const leave = () => {
      wake.current()
      clearTimeout(late.current)
      wake.current = rest()
      late.current = window.setTimeout(() => wake.current(), GIVE_UP)
    }
    const click = (e: globalThis.MouseEvent) => { if (leads(e)) leave() }
    addEventListener('click', click)
    addEventListener('popstate', leave)
    addEventListener('pointerdown', touch, {passive: true})
    document.addEventListener('touchstart', nothing, {passive: true}) // без этого Safari на iPhone не показывает нажатое состояние кнопок
    return () => { removeEventListener('click', click); removeEventListener('popstate', leave); removeEventListener('pointerdown', touch); document.removeEventListener('touchstart', nothing) }
  }, [])
  return null
}
