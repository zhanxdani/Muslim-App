'use client'
import {usePathname} from 'next/navigation'
import {useEffect} from 'react'

/** Верхняя полоса телефона того же цвета, что и край страницы под ней: небо продолжается до самого верха. */
function paint() {
  const sky = document.querySelector('.shell .sky'), color = sky ? getComputedStyle(sky).getPropertyValue('--s1').trim() : getComputedStyle(document.body).backgroundColor
  let meta = document.querySelector<HTMLMetaElement>('meta[name=theme-color]')
  if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.append(meta) }
  if (color && meta.content !== color) meta.content = color
}
export function TopBar() {
  const path = usePathname()
  useEffect(() => {
    paint()
    // вид и время суток меняются и без перехода на другую страницу
    const eye = new MutationObserver(paint)
    eye.observe(document.documentElement, {attributeFilter: ['data-look', 'data-sky']})
    // небо меняет цвет плавно: окончательный известен, когда оно доехало
    const root = document.documentElement, settled = (e: TransitionEvent) => { if (e.target === root && e.propertyName === '--s1') paint() }
    root.addEventListener('transitionend', settled)
    return () => { eye.disconnect(); root.removeEventListener('transitionend', settled) }
  }, [path])
  return null
}
