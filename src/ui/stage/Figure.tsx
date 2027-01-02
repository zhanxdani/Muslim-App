'use client'
import {useEffect, useRef, useState, type MouseEvent, type PointerEvent} from 'react'
import {config} from '@/config'
import {POSES, type PoseId} from '@/content/poses'
import type {Sex} from '@/content/schema'
import {t} from '@/i18n/ru'
import {Pose, type Art} from '../Pose'
import {figureShown} from './list'
import {useBlob} from '../move/useBlob'
import {Stage} from './Stage'

const f = t.figure
/** Откуда смотреть: 0 с той стороны, откуда поза понятнее, дальше спереди, сбоку, сзади. again: сколько раз просили показать движение ещё раз. */
export type Look = {view: number; again: number}
export const LOOK: Look = {view: 0, again: 0}
export const LIVE = figureShown(config.mode)

type Props = {id: PoseId; sex?: Sex | null; art: Art; title: string; from?: PoseId; finger?: boolean; look?: Look; hint?: boolean}
/** Поза намаза: объёмная фигура, которую можно повернуть. Когда поза меняется, фигура переходит в неё сама. Пока человек не выбрал, видны обе. Пока имам не посмотрел фигуру, в открытой сборке стоит плоский рисунок. */
export function Figure({id, sex, art, title, from, finger = false, look = LOOK, hint = true}: Props) {
  const start = useRef<[number, number] | null>(null), dragged = useRef(false)
  if (!LIVE) return <Pose id={id} sex={sex} art={art} title={title} />
  const shown: Sex[] = sex ? [sex] : ['male', 'female'], data = {pose: POSES.indexOf(id), from: from ? POSES.indexOf(from) : -1, finger: +finger, ...look}
  // повернули фигуру: это не касание, шаг листать не нужно
  const down = (e: PointerEvent) => { start.current = [e.clientX, e.clientY]; dragged.current = false }
  const move = (e: PointerEvent) => { const s = start.current; if (s && e.buttons && Math.hypot(e.clientX - s[0], e.clientY - s[1]) > 8) dragged.current = true }
  const click = (e: MouseEvent) => { if (dragged.current) e.stopPropagation(); dragged.current = false }
  return (
    <div className="poses figures" onPointerDown={down} onPointerMove={move} onClick={click}>
      {shown.map(s => (
        <Stage key={s} flow model="figure" className="figure" label={t.prayer.pose(title, s)} hint={hint && shown.length === 1} data={{...data, sex: +(s === 'female')}}
          still={<div className="art" dangerouslySetInnerHTML={{__html: art[`pose-${id}-${s}`]!}} />} />
      ))}
    </div>
  )
}
/** Кнопки под фигурой: показать движение ещё раз и посмотреть с другой стороны. Нужны и тем, кому неудобно поворачивать рукой. */
export function FigureTools({look, onLook}: {look: Look; onLook: (l: Look) => void}) {
  const box = useRef<HTMLDivElement>(null), [live, setLive] = useState(false), [track, blob] = useBlob<HTMLDivElement>(live && look.view)
  // без объёма поворачивать нечего, и кнопок не видно
  useEffect(() => {
    const view = box.current!.parentElement!, read = () => setLive(!!view.querySelector('.figure[data-state=live]')), watch = new MutationObserver(read)
    read()
    watch.observe(view, {subtree: true, childList: true, attributes: true, attributeFilter: ['data-state']})
    return () => watch.disconnect()
  }, [])
  return (
    <div className="figure-tools" ref={box} onClick={e => e.stopPropagation()}>
      {live && <>
        <button type="button" onClick={() => onLook({...look, again: look.again + 1})}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.200-5.100M5 4v4.500h4.500" /></svg>{f.again}</button>
        <div role="group" aria-label={f.from} className="track" ref={track}><i className="blob" ref={blob} />{f.views.map((name, i) => <button key={name} type="button" aria-pressed={look.view === i + 1} data-on={look.view === i + 1 ? '' : undefined} onClick={() => onLook({...look, view: look.view === i + 1 ? 0 : i + 1})}>{name}</button>)}</div>
      </>}
    </div>
  )
}
/** Поза, из которой пришли в шаг n: последняя другая поза перед ним. */
export const poseBefore = (poses: readonly PoseId[], n: number): PoseId | undefined => poses.slice(0, n).findLast(p => p !== poses[n])
/** В каких шагах поднимают указательный палец: в обоих ташаххудах. */
export const raises = (step: string) => /-(tashahhud|first-sitting)$/.test(step)
