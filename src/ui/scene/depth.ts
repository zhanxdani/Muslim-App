'use client'
import {useLayoutEffect} from 'react'

/* Глубина пейзажа: слои чуть сдвигаются за мышью или за наклоном телефона, ближние сильнее дальних.
   Здесь только число от −1 до 1; на сколько сдвинуть каждый слой, решает scene.css. */
const clamp = (v: number) => Math.max(-1, Math.min(1, v))
/** Где мышь по ширине экрана: −1 у левого края, 1 у правого. */
export const lean = (x: number, width: number) => width > 0 ? clamp(x / width * 2 - 1) : 0
/** Наклон телефона влево-вправо в градусах, считая от того, как его держали вначале. */
export const tilt = (gamma: number, base: number) => clamp((gamma - base) / 18)

let users = 0, stop = () => {}, want = 0, base: number | null = null
const paint = () => { for (const e of document.querySelectorAll<HTMLElement>('.sky>.back,.sky .back')) e.style.setProperty('--lean', want.toFixed(3)) }
function start() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return () => {}
  let frame = 0
  const set = (v: number) => { want = v; frame ||= requestAnimationFrame(() => { frame = 0; paint() }) }
  const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') set(lean(e.clientX, innerWidth)) }
  const rest = () => set(0)
  const turn = (e: DeviceOrientationEvent) => { if (e.gamma === null) return; base ??= e.gamma; set(tilt(e.gamma, base)) }
  addEventListener('pointermove', move, {passive: true})
  document.documentElement.addEventListener('mouseleave', rest)
  // на айфоне наклон выдают только после вопроса человеку; спрашивать ради украшения не будем
  const free = 'DeviceOrientationEvent' in window && !('requestPermission' in DeviceOrientationEvent)
  if (free) addEventListener('deviceorientation', turn, {passive: true})
  return () => { removeEventListener('pointermove', move); document.documentElement.removeEventListener('mouseleave', rest); if (free) removeEventListener('deviceorientation', turn); cancelAnimationFrame(frame) }
}
/** Включает глубину, пока на экране есть хоть один пейзаж. Пейзаж новой страницы сразу стоит так, как стоял прежний, и не доезжает. */
export function useDepth() {
  useLayoutEffect(() => { if (!users++) stop = start(); if (want) paint(); return () => { if (!--users) stop() } }, [])
}
