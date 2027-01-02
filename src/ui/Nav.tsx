'use client'
import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import Link from './Go'
import {t} from '@/i18n/ru'
import {BASE} from '@/i18n/lang'

export type Tab = 'today' | 'path' | 'prayer' | 'quran' | 'wiki' | 'profile'
const TABS: {id: Tab; href: string; icon: string}[] = [
  {id: 'today', href: '/', icon: 'M12 8.500a5.500 5.500 0 0 0-5.500 5.500v1h11v-1a5.500 5.500 0 0 0-5.500-5.500zM12 2.500v2.500M4.300 5.800 6 7.500M19.700 5.800 18 7.500M2 15h1M21 15h1M4 19.500h16'},
  {id: 'path', href: '/put/', icon: 'M5 20c8 0 2-8 9-8s3-8 6-8M5 20h.01'},
  {id: 'prayer', href: '/namaz/', icon: 'M4 20v-7a8 8 0 0 1 16 0v7zM12 5V2M9 20v-4a3 3 0 0 1 6 0v4'},
  {id: 'quran', href: '/koran/', icon: 'M12 6.5C9.5 4.6 6.4 4 3 4v14c3.4 0 6.5.6 9 2.5 2.5-1.9 5.6-2.5 9-2.5V4c-3.4 0-6.5.6-9 2.5zM12 6.5v14'},
  {id: 'wiki', href: '/enciklopediya/', icon: 'M4 4h4v16H4zM8 4h4v16H8zM13.6 5l3.8-1 4 15.300-3.800 1z'},
  {id: 'profile', href: '/profil/', icon: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 4-6 8-6s8 2 8 6'},
]
/** Программа соседних вкладок подгружается заранее, один раз за посещение: иначе по нажатию прежняя страница стоит, пока она не придёт. */
let warmed = false
async function warm(now: string) {
  const have = new Set<string | null>([...document.scripts].map(s => s.getAttribute('src')))
  for (const {href} of TABS) {
    if (href === now) continue
    try {
      const page = await (await fetch(BASE + href, {credentials: 'same-origin'})).text()
      for (const [, src] of page.matchAll(/<script[^>]+src="((?:\/ky)?\/_next\/static\/chunks\/[^"]+\.js)"/g)) {
        if (have.has(src!)) continue
        have.add(src!)
        // только загрузка: выполнит кусок сама программа, когда вкладку откроют
        document.head.append(Object.assign(document.createElement('link'), {rel: 'preload', as: 'script', href: src}))
      }
    } catch { /* нет сети: вкладка подгрузит своё по нажатию, как раньше */ }
  }
  document.documentElement.dataset.warm = ''
}
/** По нажатию прежнее содержимое сразу уходит, на экране остаются небо и меню. Метку снимает новая страница. */
let stuck = 0
function goAway() {
  document.documentElement.dataset.leaving = ''
  clearTimeout(stuck)
  stuck = window.setTimeout(arrived, 4000) // переход не состоялся: вернём страницу
}
function arrived() { clearTimeout(stuck); delete document.documentElement.dataset.leaving }
/** Где была метка, когда прежнее меню исчезло. Новое меню продолжает её путь с этого места. */
let was: DOMRect | null = null
/** Едет ли метка до вкладки. Движение считает видеочип, поэтому оно не замирает, пока собирается новый экран. */
function fly(mark: HTMLElement, from: DOMRect, to: DOMRect, back = false) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const far = to.left - from.left, a = {translate: `${back ? -far : 0}px 0`}, b = {translate: `${back ? 0 : far}px 0`}
  // на телефоне все вкладки одной ширины, на компьютере метка ещё и растягивается
  const wide = Math.abs(to.width - from.width) > 1
  mark.animate?.([wide ? {...a, width: `${from.width}px`} : a, wide ? {...b, width: `${to.width}px`} : b], {duration: 360, easing: 'cubic-bezier(.3,1.3,.45,1)', fill: back ? 'none' : 'forwards'})
}
const LIT = 46
/** Место метки внутри вкладки: на телефоне вокруг значка, на компьютере вся вкладка. */
function seat(link: Element, mark: HTMLElement) {
  const box = link.getBoundingClientRect(), small = mark.offsetWidth === LIT
  return small ? new DOMRect(box.left + box.width / 2 - LIT / 2, box.top, LIT, box.height) : box
}
export function Nav({active}: {active?: Tab}) {
  const mark = useRef<HTMLElement>(null), [to, setTo] = useState<Tab | null>(null)
  useLayoutEffect(() => {
    arrived()
    const el = mark.current
    if (!el) return
    if (was) fly(el, was, el.getBoundingClientRect(), true)
    was = null
    return () => { was = el.getBoundingClientRect() }
  }, [])
  useEffect(() => {
    if (warmed) return
    warmed = true
    const now = TABS.find(x => x.id === active)?.href ?? '', idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1200))
    idle(() => { void warm(now) })
  }, [active])
  const press = (id: Tab, link: Element) => {
    if (id === active) return
    setTo(id)
    goAway()
    if (mark.current) fly(mark.current, mark.current.getBoundingClientRect(), seat(link, mark.current))
  }
  return (
    <nav className="nav" aria-label={t.nav.label}>
      <img src="/icon.svg" alt="" width="44" height="44" />
      {TABS.map(({id, href, icon}) => (
        <Link key={id} href={href} aria-current={id === active ? 'page' : undefined} data-lit={id === to ? '' : undefined} data-dim={to && id === active ? '' : undefined}
          onClick={e => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) press(id, e.currentTarget) }}>
          {id === active && <i className="here" ref={mark} />}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
          {t.nav[id]}
        </Link>
      ))}
    </nav>
  )
}
