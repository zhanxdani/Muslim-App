'use client'
import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react'
import {headingOf, LOST, steady, turn, type Heading, type Reading} from '@/qibla/heading'

/** ask: iPhone ждёт касания. none: компаса нет. silent: доступ дан, а компас молчит. */
export type Compass = 'wait' | 'ask' | 'refused' | 'silent' | 'none' | 'on'
type Asks = {requestPermission?: () => Promise<'granted' | 'denied'>}
const asks = () => (typeof DeviceOrientationEvent === 'undefined' ? undefined : (DeviceOrientationEvent as unknown as Asks))
const EVENTS = ['deviceorientationabsolute', 'deviceorientation'] as const
/** Телефон с компасом отвечает сразу. */
const PATIENCE = 1200

/** Живой компас. Градусы приходят в onTurn каждый кадр, поэтому мимо состояния React. */
export function useCompass(onTurn: (h: Heading) => void): {state: Compass; start: () => void} {
  const [state, setState] = useState<Compass>('wait'), latest = useRef(onTurn), quiet = useRef<ReturnType<typeof setTimeout>>(undefined)
  useLayoutEffect(() => { latest.current = onTurn })
  const listenFor = useCallback((then: Compass) => { clearTimeout(quiet.current); quiet.current = setTimeout(() => setState(s => (s === 'on' ? s : then)), PATIENCE) }, [])
  useEffect(() => {
    let was: number | null = null, goal: Heading | null = null, frame = 0
    // Телефон замер и молчит, а стрелка ещё в пути: ведём её до конца сами
    const step = () => {
      frame = 0
      if (!goal) return
      was = was === null ? goal.degrees : steady(was, goal.degrees)
      latest.current({...goal, degrees: was})
      if (Math.abs(turn(was, goal.degrees)) > .2) frame = requestAnimationFrame(step)
    }
    // Chrome тоже знает requestPermission, но компас отдаёт и без спроса. Поэтому сначала слушаем, а кнопку показываем, если телефон молчит
    listenFor(typeof asks()?.requestPermission === 'function' && navigator.maxTouchPoints > 0 ? 'ask' : 'none')
    const hear = (e: Event) => {
      const r = e as Event & Reading, h = headingOf(r, screen.orientation?.angle ?? 0, (window as {orientation?: number}).orientation)
      if (h) { goal = h; setState('on') } else if (goal && (r.webkitCompassAccuracy ?? 0) < 0) goal = {...goal, off: LOST}
      else return
      frame ||= requestAnimationFrame(step)
    }
    for (const name of EVENTS) addEventListener(name, hear)
    return () => { clearTimeout(quiet.current); cancelAnimationFrame(frame); for (const name of EVENTS) removeEventListener(name, hear) }
  }, [listenFor])
  const start = useCallback(() => {
    asks()?.requestPermission?.().then(a => { if (a === 'granted') listenFor('silent'); else setState('refused') }, () => setState('refused'))
  }, [listenFor])
  return {state, start}
}
