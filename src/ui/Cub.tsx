'use client'
import {useEffect, useRef, useState} from 'react'
import {Picture} from './Pose'

/** Как барс отвечает на касание: прыжок, покачать головой, махнуть хвостом. Идут по кругу. */
const MOVES = ['jump', 'shake', 'wag'] as const, LASTS = 850

/** Герой лёгкого вида. Если его коснуться, он отвечает коротким движением. Это только радость: на учёбу и на счёт касание не влияет. */
export function Cub({svg, label}: {svg: string; label: string}) {
  const [move, setMove] = useState<(typeof MOVES)[number]>(), turn = useRef(0), timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const play = () => {
    if (move) return
    setMove(MOVES[turn.current++ % MOVES.length])
    timer.current = window.setTimeout(() => setMove(undefined), LASTS)
  }
  return <div className="playful-only cub" data-move={move} onClick={play}><Picture svg={svg} label={label} /></div>
}
