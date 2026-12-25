'use client'
import {useEffect, useState} from 'react'
import {countAt} from './counting'

const LASTS = 700
/** Число, которое на глазах досчитывает до итога. Тем, кто просил меньше движения, итог виден сразу. */
export function Count({to, text}: {to: number; text: (n: number) => string}) {
  const [n, setN] = useState(to)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0, start = 0
    const step = (now: number) => {
      start ||= now
      const next = countAt(to, now - start, LASTS)
      setN(next)
      if (next < to) frame = requestAnimationFrame(step)
    }
    setN(0)
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [to])
  return <>{text(n)}</>
}
