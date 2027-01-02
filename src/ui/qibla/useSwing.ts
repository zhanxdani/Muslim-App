'use client'
import {useLayoutEffect, useState} from 'react'
import {turn} from '@/qibla/heading'

/** Куда коврик смотрел в последний раз: сменился город, и он поворачивается оттуда. Пока менять не с чего, он сразу стоит как нужно. */
let last: number | null = null
/** Угол коврика для рисунка. Сначала прежний, сразу после показа новый, по короткой стороне; сам поворот делает transition в CSS. */
export function useSwing(bearing: number): number {
  const [angle, setAngle] = useState(last ?? bearing)
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => setAngle(was => (last = was + turn(was, bearing))))
    return () => cancelAnimationFrame(frame)
  }, [bearing])
  return angle
}
