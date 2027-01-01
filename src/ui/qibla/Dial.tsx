'use client'
import {useId, type Ref} from 'react'
import {phaseOf, type Sun} from '@/qibla/sun'
import {t} from '@/i18n/ru'
import {Kaaba} from './Kaaba'
import {useSwing} from './useSwing'

const at = (degrees: number, r: number): [number, number] => { const a = degrees * Math.PI / 180; return [Math.round(r * Math.sin(a) * 10) / 10, Math.round(-r * Math.cos(a) * 10) / 10] }
const move = ([x, y]: [number, number]) => ({transform: `translate(${x}px,${y}px)`})
/** Деревья и тюльпаны: угол от дороги к Каабе, расстояние от середины, размер. Дорога остаётся свободной. */
const TREES = [[64, 112, 1], [118, 84, .8], [152, 122, 1.15], [212, 116, .9], [262, 96, 1.1], [306, 124, .85]] as const
const TULIPS = [[44, 78], [48, 88], [38, 86], [190, 92], [184, 100], [196, 104], [286, 70], [292, 80], [238, 134], [95, 138], [100, 130]] as const
const GRASS = [[30, 130], [80, 60], [110, 120], [135, 66], [172, 70], [178, 138], [225, 76], [245, 118], [280, 128], [322, 86], [330, 136], [76, 142]] as const

/**
 * Поляна сверху: в середине коврик, повёрнутый к Каабе, по краю стороны света и солнце там, где оно сейчас.
 * На заре теней нет, а солнце стоит за горизонтом, ночью вместо него Полярная звезда, если её отсюда видно.
 * Круг поворачивает переменная --h (градус, куда смотрит верх экрана): её ставит живой компас, а без него рука человека.
 * Коврик с поляной поворачивается отдельно: сменился город, и он плавно разворачивается к Каабе.
 */
export function Dial({bearing, sun, polar, label, live, ref}: {bearing: number; sun: Sun | null; polar: boolean; label: string; live: boolean; ref?: Ref<HTMLDivElement>}) {
  const k = useId(), swing = useSwing(bearing), aim = {transform: `rotate(${swing}deg)`}, phase = sun && phaseOf(sun.altitude), shade = sun && phase === 'sun' ? Math.max(30, Math.min(58, 15 / Math.tan(sun.altitude * Math.PI / 180))) : 0
  return (
    <div className="dial" ref={ref} role="img" aria-label={label} data-live={live || undefined}>
      <svg viewBox="-240 -240 480 480" aria-hidden="true">
        <defs>
          <radialGradient id={`${k}m`} gradientUnits="userSpaceOnUse" cx="-50" cy="-60" r="240"><stop offset="0" stopColor="var(--h1)" /><stop offset=".55" stopColor="var(--h2)" /><stop offset="1" stopColor="var(--h3)" /></radialGradient>
          <radialGradient id={`${k}r`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="212"><stop offset=".76" stopColor="var(--lapis-d)" /><stop offset=".82" stopColor="var(--lapis)" /><stop offset="1" stopColor="var(--lapis)" /></radialGradient>
          <radialGradient id={`${k}c`} cx=".36" cy=".32" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /></radialGradient>
          <linearGradient id={`${k}w`} gradientUnits="userSpaceOnUse" x1="0" y1="-40" x2="0" y2="-150"><stop offset="0" stopColor="var(--gilt)" stopOpacity="0" /><stop offset=".3" stopColor="var(--gilt)" stopOpacity=".7" /><stop offset="1" stopColor="var(--gilt)" stopOpacity=".95" /></linearGradient>
          <radialGradient id={`${k}s`}><stop offset="0" stopColor="#ffd34d" stopOpacity=".9" /><stop offset="1" stopColor="#ffd34d" stopOpacity="0" /></radialGradient>
          <clipPath id={`${k}e`}><circle r="162" /></clipPath>
        </defs>
        <g className="rose">
          <circle r="212" fill={`url(#${k}r)`} stroke="var(--gilt)" strokeWidth="4" />
          {Array.from({length: 72}, (_, i) => i % 18 !== 0 && <path key={i} d={i % 2 ? 'M0-205v7' : i % 9 ? 'M0-205v13' : 'M0-205v22'} transform={`rotate(${i * 5})`} stroke="var(--gilt)" strokeWidth={i % 2 ? 1.5 : 2.5} strokeLinecap="round" />)}
          {t.qibla.letters.map((l, i) => <g key={l} style={move(at(i * 90, 187))}><text className="qib-up letter" data-main={i === 0 || undefined} textAnchor="middle" dy=".36em">{l}</text></g>)}
          <circle r="164" fill={`url(#${k}m)`} stroke="var(--gilt)" strokeWidth="2.5" />
          <g className="aim" style={aim}>
            <g fill="none" stroke="var(--on)" strokeOpacity=".28" strokeWidth="2" strokeLinecap="round">{GRASS.map(([a, r]) => <path key={a} d="M-5-4l3 5M0-7v8M5-4L2 1" transform={`translate(${at(a, r)}) rotate(${-bearing})`} />)}</g>
            <g fill="var(--tulip)">{TULIPS.map(([a, r]) => <circle key={`${a}`} r="4" transform={`translate(${at(a, r)})`} />)}</g>
            <path className="way" d="M-9-52L-17-140H17L9-52z" fill={`url(#${k}w)`} />
            <path className="steps" d="M0-58V-122" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeDasharray=".1 14" />
            {sun && phase === 'sun' && <g className="shade" clipPath={`url(#${k}e)`}>{TREES.map(([a, r, s]) => <path key={a} d={`M0 0V${-shade * s}`} transform={`translate(${at(a, r)}) rotate(${sun.azimuth + 180 - bearing})`} stroke="#04222c" strokeOpacity=".3" strokeWidth={26 * s} strokeLinecap="round" />)}</g>}
            {TREES.map(([a, r, s]) => (
              <g key={a} transform={`translate(${at(a, r)}) scale(${s})`}>
                <path d="M0-19a9 9 0 0 1 13 5 9 9 0 0 1 5 13A9 9 0 0 1 13 13 9 9 0 0 1 0 19a9 9 0 0 1-13-6A9 9 0 0 1-18-1a9 9 0 0 1 5-13A9 9 0 0 1 0-19z" fill="var(--forest)" />
                <circle r="11" cx="-3" cy="-4" fill="var(--h1)" fillOpacity=".55" /><circle r="17" fill={`url(#${k}c)`} fillOpacity=".5" />
              </g>
            ))}
            <rect x="-31" y="-47" width="62" height="102" rx="5" fill="#04222c" opacity=".26" />
            <path d="M-26-57v-5M-16-57v-5M-6-57v-5M6-57v-5M16-57v-5M26-57v-5M-26 51v5M-16 51v5M-6 51v5M6 51v5M16 51v5M26 51v5" stroke="var(--rug-line)" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="-31" y="-54" width="62" height="102" rx="5" fill="var(--rug)" stroke="var(--rug-line)" strokeWidth="3" />
            <path d="M-20 41v-60c0-14 13-12 20-26 7 14 20 12 20 26v60z" fill="var(--rug-edge)" stroke="var(--rug-line)" strokeWidth="2.5" />
            <path d="M0-19l6 9-6 9-6-9zM0 7l6 9-6 9-6-9z" fill="var(--rug-line)" />
            <g transform="translate(0 -150)"><g className="aim" style={{transform: `rotate(${-swing}deg)`}}><g className="qib-up"><g transform="scale(1.05)"><Kaaba /></g></g></g></g>
          </g>
          {sun && phase !== 'star' ? <g className="sun-mark" style={move(at(sun.azimuth, 212))}><circle r="34" fill={`url(#${k}s)`} /><circle r="14" fill="#ffc531" stroke="#fff6d8" strokeWidth="3" /></g>
            : polar && <g className="star-mark" style={move(at(0, 226))}><path d="M0-20L4-4 20 0 4 4 0 20-4 4-20 0-4-4z" fill="#fff" stroke="#24557a" strokeWidth="1.500" /></g>}
        </g>
        {!live && <circle className="grip" r="196" fill="none" stroke="#fff" strokeOpacity="0" strokeWidth="76" />}
        {live && <path className="nose" d="M0-196l-15-34h30z" fill="var(--on)" stroke="#04222c" strokeOpacity=".5" strokeWidth="2" strokeLinejoin="round" />}
      </svg>
    </div>
  )
}
