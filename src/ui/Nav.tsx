'use client'
import {usePathname} from 'next/navigation'
import {useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent} from 'react'
import Link from 'next/link'
import {t} from '@/i18n/ru'
import {BASE} from '@/i18n/lang'
import {pour} from './move/liquid'
import {alone, tabOf, type Tab} from './tabs'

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
/** Палец на меню. on: он уже ведёт каплю, а не просто нажал. */
type Hold = {id: number; from: number; x: number; on: boolean; at: number; frame: number}

/** Меню одно на весь сайт. Капля под выбранной вкладкой перетекает к нажатой сразу, не дожидаясь страницы, и её можно вести пальцем. */
export function Nav() {
  const path = usePathname() ?? '/'
  const [heading, setHeading] = useState<{tab: Tab; from: string} | null>(null) // куда нажали, пока страница ещё прежняя
  const [under, setUnder] = useState<Tab | null>(null) // вкладка под пальцем
  const dock = useRef<HTMLDivElement>(null), drop = useRef<HTMLElement>(null), hold = useRef<Hold | null>(null), led = useRef(0)
  const now = tabOf(path), lit = under ?? (heading?.from === path ? heading.tab : now), at = TABS.findIndex(x => x.id === lit)
  // страница так и не открылась (нет связи): отметка возвращается на место
  useEffect(() => {
    if (!heading) return
    const late = setTimeout(() => setHeading(null), 6000)
    return () => clearTimeout(late)
  }, [heading])
  const [first] = useState(at), seated = useRef(at) // на первом кадре место капли известно уже из самой страницы

  /** Сажает каплю на вкладку: она перетекает оттуда, где её сейчас видно. */
  const seat = (to: number) => {
    const el = drop.current, was = seated.current
    if (!el) return
    const from = el.getBoundingClientRect()
    seated.current = to
    if (to < 0) return
    el.getAnimations?.().forEach(a => a.cancel())
    el.style.transform = ''
    el.style.setProperty('--at', String(to))
    if (was >= 0) pour(el, from, el.getBoundingClientRect())
  }
  useLayoutEffect(() => { if (!hold.current?.on && at !== seated.current) seat(at) }, [at])
  useEffect(() => {
    if (warmed) return
    warmed = true
    const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1200)), here = TABS.find(x => x.id === now)?.href ?? ''
    idle(() => { void warm(here) })
  }, [now])

  /** Капля догоняет палец и вытягивается тем сильнее, чем быстрее он едет. */
  const follow = () => {
    const h = hold.current, el = drop.current, box = dock.current
    if (!h?.on || !el || !box) return
    const w = el.offsetWidth, left = box.getBoundingClientRect().left + el.offsetLeft, aim = Math.max(0, Math.min((TABS.length - 1) * w, h.x - left - w / 2))
    const step = (aim - h.at) * (matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.4), long = Math.min(0.45, (Math.abs(step) / w) * 1.5)
    h.at += step
    el.style.transform = `translate(${h.at - seated.current * w - (long * w) / 2}px,0) scale(${1 + long},${1 / (1 + long * 0.45)})`
    h.frame = requestAnimationFrame(follow)
  }
  const down = (e: PointerEvent) => {
    led.current = 0
    if (e.isPrimary && !e.button) hold.current = {id: e.pointerId, from: e.clientX, x: e.clientX, on: false, at: 0, frame: 0}
  }
  const move = (e: PointerEvent) => {
    const h = hold.current, el = drop.current, box = dock.current
    if (!h || h.id !== e.pointerId || !el || !box) return
    h.x = e.clientX
    const first = box.getBoundingClientRect().left + el.offsetLeft
    if (!h.on) {
      if (Math.abs(h.x - h.from) < 10) return
      h.on = true
      h.at = seated.current < 0 ? h.x - first : el.getBoundingClientRect().left - first
      el.getAnimations?.().forEach(a => a.cancel())
      box.setPointerCapture?.(e.pointerId)
      follow()
    }
    setUnder(TABS[Math.max(0, Math.min(TABS.length - 1, Math.floor((h.x - first) / el.offsetWidth)))]!.id)
  }
  const up = (e: PointerEvent) => {
    const h = hold.current
    hold.current = null
    if (!h?.on) return
    cancelAnimationFrame(h.frame)
    led.current = e.timeStamp
    setUnder(null)
    const to = e.type === 'pointerup' && under ? TABS.findIndex(x => x.id === under) : TABS.findIndex(x => x.id === now)
    seat(to)
    if (e.type === 'pointerup') dock.current?.querySelectorAll<HTMLElement>('a')[to]?.click()
  }
  // после того как каплю отпустили, браузер шлёт ещё и обычное нажатие: вкладка уже выбрана, оно лишнее
  const extra = (e: MouseEvent) => { if (led.current && e.nativeEvent.isTrusted && e.timeStamp - led.current < 400) { e.preventDefault(); e.stopPropagation() } }

  /** Вкладка загорается под пальцем сразу, страница приходит следом. */
  const choose = (e: MouseEvent, tab: Tab) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    setHeading(tab === now ? null : {tab, from: path})
  }

  return (
    <nav className="nav" aria-label={t.nav.label} hidden={alone(path)}>
      <img src="/icon.svg" alt="" width="44" height="44" />
      <div className="dock" ref={dock} data-held={under ? '' : undefined} data-none={at < 0 ? '' : undefined}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={extra} onDragStart={e => e.preventDefault()}>
        <i className="here" ref={drop} style={{'--at': Math.max(0, first)} as object} />
        {TABS.map(({id, href, icon}) => (
          <Link key={id} href={href} draggable={false} onClick={e => choose(e, id)} aria-current={id === now ? 'page' : undefined} data-lit={id === lit ? '' : undefined}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
            {t.nav[id]}
          </Link>
        ))}
      </div>
    </nav>
  )
}
