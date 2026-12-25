'use client'
/* Пейзаж приложения. Людей, животных и надписей здесь нет, это оформление, а не учебный рисунок.
   Все цвета берутся из неба (см. scene.css), поэтому одна картинка живёт и на рассвете, и ночью.
   Пейзаж собран из слоёв: дальние едут медленнее ближних, когда страницу листают. */
import {useId, useLayoutEffect, useRef, ViewTransition, type ReactNode} from 'react'
import {useDepth} from './depth'
import {Fade, mix} from './Fade'
import {land, type P} from './shape'

/* Мечеть, юрта, ель, тюльпаны, облако, лес и горы нарисованы на странице один раз, см. Shapes.
   Цвета у каждой копии свои: они приходят от неба, под которым копия стоит. */
const Copy = ({id, x = 0, y = 0, k = 1, fill}: {id: string; x?: number; y?: number; k?: number; fill?: string}) => <use href={`#p-${id}`} transform={x || y || k !== 1 ? `translate(${x} ${y})${k === 1 ? '' : ` scale(${k})`}` : undefined} fill={fill} />
type Put = {x?: number; y?: number; k?: number}
/** Точка (0,0) у мечети: середина порога, у остальных: у земли. */
export const Mosque = (at: Put) => <Copy id="mosque" {...at} />
export const Spruce = (at: Put) => <Copy id="spruce" {...at} />
export const Yurt = (at: Put) => <Copy id="yurt" {...at} />
export const Tulips = (at: Put) => <Copy id="tulips" {...at} />

const MEADOW: P[] = [[-20, 522], [150, 494], [330, 490], [520, 512], [660, 520], [860, 520], [1080, 512], [1280, 506], [1460, 520]]
const SLOPE: P[] = [[-20, 560], [140, 534], [330, 528], [520, 540], [700, 556], [860, 576], [1040, 592], [1240, 596], [1460, 584]]
const FRONT: P[] = [[-20, 594], [180, 578], [420, 584], [640, 598], [840, 606], [1060, 604], [1260, 592], [1460, 574]]

const WIDE = {viewBox: '0 0 1440 620', preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': true} as const
/** Горы, лес, озеро, мечеть, луг с тюльпанами. Главное собрано в середине, чтобы на телефоне не обрезалось. */
export function Land() {
  const k = useId()
  return (
    <>
      <svg {...WIDE} className="land l1">
        <defs>
          <Fade id={`${k}f`} tones={[[0, 'var(--m1)'], [.75, mix('m1', 's3', 78)]]} /><Fade id={`${k}n`} tones={[[0, 'var(--m2)'], [.5, mix('m2', 'm1', 40)], [.85, mix('m1', 's3', 62)]]} />
          <Fade id={`${k}m`} tones={[[0, 'var(--s3)', 0], [.62, 'var(--s3)', .72], [1, 'var(--s3)', .2]]} />
        </defs>
        <Copy id="far" fill={`url(#${k}f)`} /><rect x="-20" y="330" width="1480" height="190" fill={`url(#${k}m)`} opacity=".7" />
        <Copy id="near" fill={`url(#${k}n)`} /><rect x="-20" y="392" width="1480" height="150" fill={`url(#${k}m)`} />
      </svg>
      <svg {...WIDE} className="land l2">
        <defs>
          <Fade id={`${k}a`} tones={[[0, mix('forest', 's3', 46)], [1, mix('forest', 's3', 72)]]} /><Fade id={`${k}b`} tones={[[0, 'var(--forest)'], [1, mix('forest', 'h1', 60)]]} />
          <Fade id={`${k}g`} tones={[[0, mix('h1', 's3', 30)], [.5, 'var(--h1)'], [1, 'var(--h2)']]} />
          <Fade id={`${k}w`} tones={[[0, mix('water', 's3', 70)], [.4, mix('water', 's3', 26)], [1, 'var(--water)']]} />
        </defs>
        <Copy id="wood-far" fill={`url(#${k}a)`} /><Copy id="wood" fill={`url(#${k}b)`} /><path fill={`url(#${k}g)`} d={land(MEADOW, 640)} />
        <path fill={`url(#${k}w)`} d="M752 556c26-16 116-22 220-21 130 1 210-9 300-7 80 2 140 0 200-2v84H752c-30-20-24-40 0-54z" />
        <Yurt x={1132} y={527} k={.8} /><Yurt x={1226} y={524} k={.58} /><Yurt x={318} y={508} k={.5} />
        <Mosque x={636} y={522} k={.98} />
      </svg>
      <svg {...WIDE} className="land glint"><path fill="none" stroke="var(--foam)" strokeWidth="3" strokeLinecap="round" d="M826 552h46M900 561h82M1010 549h58M1064 566h96M1196 552h70M1230 571h54M1320 547h66M1352 563h58" /></svg>
      <svg {...WIDE} className="land l3">
        <defs><Fade id={`${k}s`} tones={[[0, mix('h2', 'h1', 58)], [.7, 'var(--h2)']]} /><Fade id={`${k}r`} tones={[[0, 'var(--road)'], [1, mix('road', 'h3', 34)]]} /></defs>
        <path fill={`url(#${k}s)`} d={land(SLOPE, 640)} />
        <path fill={`url(#${k}r)`} d="M624 519h25c1 15 45 20 41 41-4 24-76 30-98 66h-86c18-42 100-50 114-72 8-13 5-22 4-35z" />
        <Spruce x={418} y={548} k={.86} /><Spruce x={376} y={560} k={1.1} /><Spruce x={452} y={562} k={.6} /><Spruce x={786} y={574} k={.72} /><Spruce x={1356} y={594} k={1.15} /><Spruce x={1308} y={600} k={.8} /><Spruce x={86} y={562} k={1.15} /><Spruce x={142} y={568} k={.76} /><Spruce x={214} y={560} k={.94} />
      </svg>
      <svg {...WIDE} className="land l4">
        <defs><Fade id={`${k}h`} tones={[[0, mix('h3', 'h2', 62)], [1, 'var(--h3)']]} /></defs>
        <path fill={`url(#${k}h)`} d={land(FRONT, 640)} />
        <Tulips x={44} y={606} k={.8} /><Tulips x={112} y={612} k={1.05} /><Tulips x={496} y={610} k={.62} /><Tulips x={772} y={616} k={.74} /><Tulips x={838} y={618} k={.52} /><Tulips x={1156} y={616} k={.8} /><Tulips x={1236} y={614} k={1.05} /><Tulips x={1410} y={604} k={.86} />
      </svg>
    </>
  )
}
/** Горная река: оформление ступени «Чистота». */
export function River() {
  const k = useId(), view = {viewBox: '0 0 720 400', preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': true} as const
  return (
    <>
      <svg {...view} className="land l1">
        <defs><Fade id={`${k}n`} tones={[[0, 'var(--m2)'], [.5, mix('m2', 'm1', 50)], [.9, mix('m1', 's3', 62)]]} /><Fade id={`${k}m`} tones={[[0, 'var(--s3)', 0], [.7, 'var(--s3)', .7], [1, 'var(--s3)', .2]]} /></defs>
        <Copy id="brook" fill={`url(#${k}n)`} /><rect x="-10" y="160" width="740" height="130" fill={`url(#${k}m)`} />
      </svg>
      <svg {...view} className="land l2">
        <defs><Fade id={`${k}b`} tones={[[0, mix('forest', 's3', 18)], [1, mix('forest', 'h1', 60)]]} /><Fade id={`${k}g`} tones={[[0, mix('h1', 's3', 30)], [.5, 'var(--h1)'], [1, 'var(--h2)']]} /><Fade id={`${k}w`} tones={[[0, mix('water', 's3', 62)], [.45, mix('water', 'foam', 22)], [1, 'var(--water)']]} /></defs>
        <Copy id="wood-brook" fill={`url(#${k}b)`} /><path fill={`url(#${k}g)`} d={land([[-10, 288], [140, 270], [340, 266], [540, 270], [730, 284]], 420)} />
        <path fill={`url(#${k}w)`} d="M356 270c24 10-34 20-14 38 26 22 118 20 104 54-8 20-44 34-70 50H150c44-34 168-42 168-64 0-20-74-22-66-44 8-20 72-20 104-34z" />
        <g fill="var(--stone)"><path d="M208 356c0-14 14-20 30-19 18 1 30 8 28 18-2 9-58 12-58 1zM424 350c-2-14 14-22 32-21 20 1 32 10 29 20-3 10-60 12-61 1zM400 306c0-8 8-12 17-11 10 1 16 6 14 11-2 6-31 6-31 0z" /></g>
        <g fill="var(--stone-l)" opacity=".8"><path d="M216 349c4-8 14-10 24-9 8 1 6 5-2 6-8 2-16 8-22 3zM432 342c5-9 16-11 27-9 9 1 6 6-3 7-9 1-18 7-24 2z" /></g>
        <Spruce x={118} y={346} k={1.2} /><Spruce x={66} y={366} k={.9} /><Spruce x={590} y={342} k={1.1} /><Spruce x={646} y={364} k={1.4} /><Spruce x={546} y={328} k={.66} /><Tulips x={160} y={386} k={.7} /><Tulips x={560} y={390} k={.8} />
      </svg>
      <svg {...view} className="land glint"><path fill="none" stroke="var(--foam)" strokeWidth="4" strokeLinecap="round" d="M322 288c-14 8-26 12-30 20M340 318c26 10 58 10 72 24M330 350c-18 12-50 18-78 30M404 366c-12 10-30 18-46 26M282 392c12-8 26-12 40-18" /></svg>
    </>
  )
}
/** Только дальние горы и луг: под текстом и временем намаза. */
export function Hills() {
  const k = useId(), view = {viewBox: '0 0 1440 240', preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': true} as const
  return (
    <>
      <svg {...view} className="land hills l1">
        <defs><Fade id={`${k}n`} tones={[[0, 'var(--m2)'], [.5, mix('m2', 'm1', 55)], [.95, mix('m1', 's3', 55)]]} /><Fade id={`${k}m`} tones={[[0, 'var(--s3)', 0], [.7, 'var(--s3)', .62], [1, 'var(--s3)', .2]]} /></defs>
        <Copy id="low" fill={`url(#${k}n)`} /><rect x="-20" y="110" width="1480" height="100" fill={`url(#${k}m)`} />
      </svg>
      <svg {...view} className="land hills l2">
        <defs><Fade id={`${k}b`} tones={[[0, mix('forest', 's3', 24)], [1, mix('forest', 'h1', 60)]]} /><Fade id={`${k}g`} tones={[[0, mix('h1', 's3', 24)], [.6, 'var(--h1)']]} /><Fade id={`${k}h`} tones={[[0, mix('h2', 'h1', 40)], [.8, 'var(--h2)']]} /></defs>
        <Copy id="wood-low" fill={`url(#${k}b)`} />
        <path fill={`url(#${k}g)`} d={land([[-20, 204], [200, 188], [460, 190], [720, 202], [980, 200], [1240, 188], [1460, 186]], 260)} /><Mosque x={724} y={205} k={.36} />
        <Spruce x={560} y={212} k={.5} /><Spruce x={584} y={216} k={.34} /><Spruce x={884} y={214} k={.46} /><Spruce x={250} y={212} k={.5} /><Spruce x={226} y={216} k={.36} /><Spruce x={1190} y={210} k={.5} /><Spruce x={1220} y={214} k={.36} />
        <path fill={`url(#${k}h)`} d={land([[-20, 222], [260, 212], [620, 216], [980, 224], [1240, 216], [1460, 208]], 260)} />
      </svg>
    </>
  )
}
const STARS = [[60, 40, 2], [180, 120, 1.4], [260, 60, 1.8], [340, 150, 1.2], [430, 34, 1.6], [520, 96, 2.2], [610, 46, 1.3], [690, 130, 1.7], [780, 70, 1.4], [860, 28, 2], [930, 140, 1.3], [1010, 62, 1.8], [1100, 110, 1.4], [1190, 40, 1.7], [1290, 90, 2.1], [1380, 140, 1.4], [120, 210, 1.2], [470, 200, 1.3], [830, 190, 1.2], [1240, 200, 1.4], [560, 170, 1.1], [980, 210, 1.5], [310, 230, 1.1], [1060, 180, 1], [90, 90, .9], [225, 20, 1], [390, 90, .8], [575, 20, .9], [655, 85, .8], [735, 24, 1], [815, 120, .8], [905, 84, .9], [1055, 24, .8], [1145, 72, .9], [1240, 130, .8], [1335, 36, 1], [1410, 60, .9]] as const
/** Бесконечные движения неба идут по одним часам: на новом экране облака там же, где были на прежнем. */
const LOOPS = ['drift', 'breathe', 'twinkle', 'glint']
/**
 * Небо со светилом, звёздами и облаками. children стоят поверх.
 * shared: главное небо экрана. При переходе оно не уезжает вместе с содержимым, а перетекает в небо следующего экрана. view: пейзаж вместо обычного.
 */
export function SkyBand({land = 'hills', className = '', sky, shared = false, view, children}: {land?: 'land' | 'hills' | 'river'; className?: string; sky?: string; shared?: boolean; view?: ReactNode; children?: ReactNode}) {
  const k = useId(), back = useRef<HTMLDivElement>(null)
  useDepth()
  useLayoutEffect(() => { if (shared) for (const a of back.current?.getAnimations?.({subtree: true}) ?? []) if (LOOPS.includes((a as CSSAnimation).animationName)) a.startTime = 0 }, [shared])
  const scene = (
    <div className="back" ref={back}>
      {[0, 1].map(half => <svg key={half} className="stars" viewBox="0 0 1440 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true">{STARS.map(([x, y, r], i) => i % 2 === half && <circle key={i} cx={x} cy={y} r={r} />)}</svg>)}
      <span className="orb" aria-hidden="true" />
      <div className="clouds" aria-hidden="true">
        <svg width="0" height="0"><defs><Fade id={k} tones={[[0, 'var(--cloud)'], [.45, 'var(--cloud)', .9], [1, 'var(--cloud)', .12]]} /></defs></svg>
        {[0, 1, 2, 3].map(i => <span key={i}><svg viewBox="0 0 152 68"><Copy id="cloud" fill={`url(#${k})`} /></svg></span>)}
      </div>
      {view ?? (land === 'land' ? <Land /> : land === 'river' ? <River /> : <Hills />)}
    </div>
  )
  return (
    <div className={`sky ${className}`} data-sky={sky}>
      {shared ? <ViewTransition name="sky" share="sky" default="none">{scene}</ViewTransition> : scene}
      {children}
    </div>
  )
}
