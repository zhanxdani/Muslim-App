'use client'
import {useEffect, useRef, useState, type ReactNode} from 'react'
import {t} from '@/i18n/ru'
import type {ModelName} from './list'

/* Каждая модель грузится отдельно и только тогда, когда до неё долистали. */
const LOAD = {
  kaaba: () => import('./models/kaaba'), mosque: () => import('./models/mosque'), rehal: () => import('./models/rehal'),
  lantern: () => import('./models/lantern'), moon: () => import('./models/moon'),
} satisfies Record<ModelName, () => Promise<unknown>>

/** Объёмная модель. Пока она не готова, а также там, где устройство объём не рисует, на её месте обычный рисунок still. data: числа для модели, например возраст луны. */
export function Stage({model, label, still, data, className = '', hint = true}: {model: ModelName; label: string; still: ReactNode; data?: Record<string, number>; className?: string; hint?: boolean}) {
  const box = useRef<HTMLDivElement>(null), [live, setLive] = useState(false), [used, setUsed] = useState(false), key = JSON.stringify(data ?? {})
  useEffect(() => {
    const el = box.current!, canvas = document.createElement('canvas')
    let off: (() => void) | undefined, gone = false
    canvas.setAttribute('aria-hidden', 'true')
    async function start() {
      try {
        const [{mount}, {default: make}] = await Promise.all([import('./engine'), LOAD[model]()])
        if (gone) return
        el.append(canvas)
        off = mount(el, canvas, make, {quiet: matchMedia('(prefers-reduced-motion: reduce)').matches, data: JSON.parse(key) as Record<string, number>, ready: () => !gone && setLive(true), used: () => setUsed(true), lost: () => !gone && setLive(false)})
      } catch { canvas.remove() /* устройство не рисует объём или модель не загрузилась: остаётся рисунок */ }
    }
    const near = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { near.disconnect(); void start() } }, {rootMargin: '240px'})
    near.observe(el)
    return () => { gone = true; near.disconnect(); off?.(); canvas.remove(); setLive(false) }
  }, [model, key])
  return (
    <div className={`stage ${className}`} ref={box} data-state={live ? 'live' : 'still'} data-model={model} role="img" aria-label={label}>
      <div className="stage-still" aria-hidden="true">{still}</div>
      {hint && live && !used && (
        <span className="stage-hint" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12a8 8 0 0 1 14-5.300M20 12a8 8 0 0 1-14 5.300M18 3v4h-4M6 21v-4h4" /></svg>{t.stage.hint}
        </span>
      )}
    </div>
  )
}
