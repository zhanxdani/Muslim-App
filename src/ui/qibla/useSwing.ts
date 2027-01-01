'use client'
import {useLayoutEffect, useState} from 'react'
import {turn} from '@/qibla/heading'

/** Куда коврик смотрел в последний раз: сменился город, и он поворачивается оттуда, а не появляется уже повёрнутым. */
let last = 0
/** Угол коврика для рисунка. Сначала прежний, сразу после показа новый, по короткой стороне; сам поворот делает transition в CSS. */
export function useSwing(bearing: number): number {
  const [angle, setAngle] = useState(last)
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => setAngle(was => (last = was + turn(was, bearing))))
    return () => cancelAnimationFrame(frame)
  }, [bearing])
  return angle
}
