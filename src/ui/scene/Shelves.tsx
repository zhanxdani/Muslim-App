import type {ReactNode} from 'react'
import type {Group} from '@/content/schema'
import {onion} from './shape'

/* Натюрморты для полок энциклопедии: вещи из дома и мечети. Все стоят на линии y=170. Свет слева и тень справа даёт общий градиент #p-round. */
const B = ({c, d}: {c: string; d: string}) => <><path fill={c} d={d} /><path fill="url(#p-round)" d={d} /></>
const Line = ({c = '#f2c24f', w = 2, o = 1, d}: {c?: string; w?: number; o?: number; d: string}) => <path fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} d={d} />
const At = ({x, y = 170, s = 1, r = 0, children}: {x: number; y?: number; s?: number; r?: number; children: ReactNode}) => <g transform={`translate(${x} ${y})${r ? ` rotate(${r})` : ''}${s === 1 ? '' : ` scale(${s})`}`}>{children}</g>
const Shade = ({x, w}: {x: number; w: number}) => <ellipse cx={x} cy="169" rx={w} ry="5" fill="#0b2340" opacity=".16" />

const Spine = ({x, w, h, c}: {x: number; w: number; h: number; c: string}) => (
  <At x={x}><B c={c} d={`M0 0v-${h - 4}q0-4 4-4h${w - 8}q4 0 4 4V0z`} /><Line d={`M2-${h - 12}h${w - 4}M2-${h - 18}h${w - 4}M2-12h${w - 4}`} /></At>
)
const Books = () => (
  <>
    <Shade x={58} w={46} /><Shade x={180} w={78} /><Shade x={306} w={44} />
    <Spine x={22} w={21} h={74} c="#174f97" /><Spine x={44} w={25} h={86} c="#c4502f" /><Spine x={70} w={18} h={66} c="#1f8f97" />
    <B c="#9a5f36" d="M110 100l13-7 111 71v6h-15z" /><B c="#bb7b49" d="M250 100l-13-7-111 71v6h15z" /><path fill="#7a4726" opacity=".5" d="M203 138l7-4 7 4-7 5zM143 138l7-4 7 4-7 5z" />
    <path fill="#0f6b4f" d="M92 86C122 74 156 80 180 108c24-28 58-34 88-22l3 10c-32-10-64-4-91 24-27-28-59-34-91-24z" /><Line w={1.6} d="M92 92c32-9 62-3 88 22 26-25 56-31 88-22" />
    <path fill="#fffaf0" d="M98 84C126 72 158 80 180 106V78C158 52 132 46 108 54z" /><path fill="#fff4dd" d="M262 84C234 72 202 80 180 106V78C202 52 228 46 252 54z" />
    <path fill="url(#p-round)" opacity=".7" d="M98 84C126 72 158 80 180 106V78C158 52 132 46 108 54zM262 84C234 72 202 80 180 106V78C202 52 228 46 252 54z" />
    <Line w={1.5} o={.8} d="M107 78C128 71 154 77 173 95V79C155 59 134 54 114 59zM253 78C232 71 206 77 187 95V79C205 59 226 54 246 59z" />
    <Line c="#4d6f78" w={1.5} o={.6} d="M118 65c18-3 34 2 49 16M116 70c18-3 35 2 51 16M115 75c17-3 34 2 48 13M242 65c-18-3-34 2-49 16M244 70c-18-3-35 2-51 16M245 75c-17-3-34 2-48 13" />
    <At x={306}><B c="#2f7d4d" d="M-38 0a3 3 0 0 1-3-3v-15a3 3 0 0 1 3-3h76v21z" /><path fill="#fff4dd" d="M-34-17h72v13h-72z" /><B c="#d99a35" d="M-30-21a3 3 0 0 1-3-3v-13a3 3 0 0 1 3-3h62v19z" /><path fill="#fff4dd" d="M-26-36h58v11h-58z" /></At>
    <At x={300} y={130}><Line c="#8a5a34" w={3.4} d="M6-6 26-52" /><path fill="#5d3a1f" d="M5-5l-2-6 5 1z" /><B c="#174f97" d="M-16 0c-5-6-4-14 2-18v-5h20v5c6 4 7 12 2 18z" /><path fill="#0b2a60" d="M-14-23h20v4h-20z" /></At>
  </>
)
const Lantern = ({x, s, pane, hot}: {x: number; s: number; pane: string; hot: string}) => (
  <At x={x} s={s}>
    <circle cy="-36" r="66" fill="url(#p-glow)" />
    <B c="#b8772c" d="M-27 0c0-6 4-9 10-10h34c6 1 10 4 10 10z" />
    <path fill={pane} d="M-20-10-27-58h54l-7 48z" /><path fill={hot} d="M-9-10q-4-26 9-40 13 14 9 40z" opacity=".9" /><path fill="#fff7d6" d="M0-16c-7-5-5-13 0-21 5 8 7 16 0 21z" />
    <Line c="#a8651f" w={3.4} d="M-20-10-27-58M20-10l7-48M-7-10l-3-48M7-10l3-48" /><Line c="#a8651f" w={2.4} d="M-24-36h48" />
    <B c="#d99537" d="M-32-56q32-8 64 0l-7-10h-50z" /><B c="#cf8a2e" d={onion(0, -64, 23, 36)} /><Line c="#8f5414" w={1.4} o={.6} d="M-9-66c-7-12-3-20 5-27M9-66c7-12 3-20-5-27" />
    <circle cy="-106" r="6" fill="none" stroke="#b8772c" strokeWidth="3" />
  </At>
)
const Lanterns = () => <><Shade x={82} w={32} /><Shade x={180} w={44} /><Shade x={284} w={34} /><Lantern x={82} s={.92} pane="#2fa9ae" hot="#aef0e4" /><Lantern x={284} s={1.02} pane="#d6533a" hot="#ffc79a" /><Lantern x={180} s={1.34} pane="#e9a531" hot="#ffe9a3" /></>
const Water = () => (
  <>
    <Shade x={104} w={44} /><Shade x={220} w={48} /><Shade x={314} w={36} />
    <At x={104}>
      <Line c="#a85a2c" w={9} d="M-14-112c-34-6-52 20-45 50 2 12 10 20 24 20" /><Line c="#e39a62" w={3} o={.7} d="M-18-114c-28-4-42 18-37 44" />
      <B c="#c46a36" d="M22-34c30 0 32-30 38-52 3-11 9-18 20-19l3 9c-8 2-11 8-13 18-6 26-16 58-48 58z" />
      <B c="#c9713c" d="M-28 0c-3 0-4-3-2-6 5-4 6-8 3-12-13-11-19-25-15-42 5-19 22-26 27-41 2-8 2-13-3-18h36c-5 5-5 10-3 18 5 15 22 22 27 41 4 17-2 31-15 42-3 4-2 8 3 12 2 3 1 6-2 6z" />
      <B c="#b5622f" d="M-20-118c0-10 9-17 20-20 11 3 20 10 20 20z" /><circle cy="-141" r="4.5" fill="#e0a05c" />
      <Line w={2.2} d="M-24-18h48M-42-52q42 12 84 0M-41-60q41 12 82 0M-13-98h26" /><Line w={1.8} o={.8} d="M-30-55c4 14 10 14 14 2 4 12 10 12 16 1 6 11 12 11 16-1 4 12 10 12 14-2" />
      <path fill="#fff" opacity=".28" d="M-27-34c-8-14-4-28 8-38-4 12-6 24-2 38z" />
    </At>
    <At x={220}>
      <B c="#d98a50" d="M-56-34H56C52-12 36 0 18 0h-36c-18 0-34-12-38-34z" /><ellipse cy="-34" rx="58" ry="9" fill="#a85a2c" /><ellipse cy="-33" rx="51" ry="6.4" fill="#7fd0e6" /><path fill="#e3f8fc" opacity=".85" d="M-34-34c10-3 26-4 40-3-12 1-26 2-34 5zM12-31c10 0 18-1 24-3-3 3-14 5-24 5z" />
      <Line w={2} d="M-50-22q50 13 100 0" /><Line w={1.6} o={.8} d="M-38-14l6-4 6 5 6-4 6 5 7-4 7 4 6-5 6 4 6-5 6 4" />
    </At>
    <At x={314}>{([['#f5efe2', '#d9cbb1', 0], ['#2fa3a8', '#1d7f86', -19], ['#f08a6c', '#d2674a', -38], ['#fff8ea', '#ddcfb5', -57]] as const).map(([c, edge, y]) => <g key={y} transform={`translate(0 ${y})`}><B c={c} d="M-30 0a9 9 0 0 1 0-18h62v18z" /><Line c={edge} w={1.6} d="M-30-9h62M12-18v18M18-18v18" /></g>)}</At>
  </>
)
const Beads = () => (
  <g fill="#0f7d63">{Array.from({length: 26}, (_, i) => { const u = (i / 26) * Math.PI * 2; return <circle key={i} cx={Math.round(Math.sin(u) * 19)} cy={Math.round(44 - Math.cos(u) * 40)} r="4.3" fill={i === 13 ? '#f2c24f' : i % 13 === 7 ? '#f2c24f' : undefined} /> })}</g>
)
const Rugs = () => (
  <>
    <Shade x={112} w={88} /><Shade x={310} w={26} />
    {([['#b23a2b', '#f2c24f', 0, 26], ['#17608f', '#f5dfae', 6, 24], ['#1f7f5c', '#f2c24f', -4, 24]] as const).reduce<{y: number; out: ReactNode[]}>(({y, out}, [c, line, dx, h], i) => ({
      y: y - h,
      out: [...out, <g key={i} transform={`translate(${112 + dx} ${y})`}>
        <Line c="#f3e3bf" w={1.8} d="M-76-3h-9M-76-7h-10M-76-11h-9M-76-15h-10M-76-19h-9" /><B c={c} d={`M-76 0v-${h - 1}H66a${h / 2 - .5} ${h / 2 - .5} 0 0 1 0 ${h - 1}z`} />
        <Line c={line} w={1.8} d={`M-76-5H66M-76-${h - 6}H66`} /><Line c={line} w={1.7} o={.9} d={`M-64-${h / 2}${'l7-5 7 5-7 5zm20 0'.repeat(6)}`} /><Line c="#0b2340" w={1.4} o={.35} d={`M66-${h / 2}H40`} />
      </g>],
    }), {y: 170, out: []}).out}
    <At x={104} y={96}><B c="#123f6d" d="M-38 0v-22c0-20 16-31 38-31s38 11 38 31V0q-38 6-76 0z" /><path fill="#0b2a4d" d="M-39-14q39 7 78 0V0q-39 7-78 0z" /><Line w={2} d="M-39-14q39 7 78 0M-39-1q39 7 78 0" /><Line c="#f6e6c0" w={1.9} d="M-31-6q4-6 8 1t8 0 8 1 7 0 7 0 8-1 8 0 8-1M0-52v18M-14-49c2 10 6 15 14 17 8-2 12-7 14-17M-27-41c4 10 12 16 27 18 15-2 23-8 27-18" /><circle cy="-53" r="4" fill="#f2c24f" /></At>
    <At x={240} y={38}><path d="M-9-2q9-8 18 0" fill="none" stroke="#8a5a34" strokeWidth="4" strokeLinecap="round" /><Beads /><Line c="#f2c24f" w={3} d="M0 88v8" /><path fill="#c4502f" d="M-5 95H5l3 20q-8 4-16 0z" /></At>
    <At x={310}><B c="#d99537" d="M-22 0c-3-3-3-7 0-9h44c3 2 3 6 0 9z" /><circle cy="-37" r="31" fill="#b8772c" /><circle cy="-37" r="31" fill="url(#p-round)" /><circle cy="-37" r="25" fill="#fffaf0" /><Line c="#4d6f78" w={2} d="M0-59v5M0-15v-5M22-37h-5M-22-37h5" /><path fill="#d3502f" d="M-12-49 4-41-4-33z" /><path fill="#174f97" d="M12-25-4-33l8-8z" /><circle cy="-37" r="3" fill="#f2c24f" /><circle cy="-72" r="5" fill="none" stroke="#b8772c" strokeWidth="3" /></At>
  </>
)
const Date = ({x, y, r, c}: {x: number; y: number; r: number; c: string}) => <g transform={`translate(${x} ${y}) rotate(${r})`}><ellipse rx="13" ry="8" fill={c} /><ellipse rx="13" ry="8" fill="url(#p-round)" /><path d="M-7-3q6-3 12-1" fill="none" stroke="#ffe0b8" strokeWidth="1.8" strokeLinecap="round" opacity=".6" /></g>
const Dates = () => (
  <>
    <Shade x={96} w={48} /><Shade x={190} w={22} /><Shade x={286} w={54} />
    <At x={96}>
      {([[-30, -57, -14, '#6e3115'], [-8, -60, 8, '#84401c'], [16, -60, -10, '#6e3115'], [36, -56, 16, '#7a3a19'], [-19, -70, 18, '#7a3a19'], [4, -72, -12, '#94491f'], [26, -69, 10, '#6e3115'], [-6, -82, 10, '#84401c'], [15, -82, -16, '#7a3a19']] as const).map(([x, y, r, c]) => <Date key={`${x}${y}`} x={x} y={y} r={r} c={c} />)}
      <B c="#f7f3ea" d="M-62-52H62c-4 16-24 26-46 27l6 19c1 3 6 3 6 6h-56c0-3 5-3 6-6l6-19c-22-1-42-11-46-27z" /><Line c="#1f79a8" w={2} d="M-56-46H56" /><Line c="#1f79a8" w={1.8} d="M-42-39q7 8 14 0t14 0 14 0 14 0 14 0 14 0" />
    </At>
    <At x={190}><path fill="#dff3f7" opacity=".75" d="M-17-58h34l-4 56q0 2-2 2h-22q-2 0-2-2z" /><path fill="#8ed3e6" d="M-15.500-40q15 5 31 0l-2.700 36q0 2-2 2h-21q-2 0-2-2z" /><path fill="#fff" opacity=".7" d="M-11-50h5l2 44h-4z" /><Line c="#a7d3de" w={2} d="M-17-58h34" /></At>
    <At x={286}>
      <B c="#1c7a5a" d="M-48 0v-76h96V0z" /><path fill="#135c43" d="M-52-88h104v14h-104z" /><path fill="url(#p-round)" d="M-52-88h104v14h-104z" />
      <path fill="#0a3a2a" d="M-22-88h44v5h-44z" /><circle cy="-98" r="16" fill="#f2c24f" /><circle cy="-98" r="16" fill="url(#p-round)" /><circle cy="-98" r="11.500" fill="none" stroke="#c98d1f" strokeWidth="2" /><path fill="#135c43" d="M-24-84h48v10h-48z" />
      <Line w={2.2} d="M-40-67h80v59h-80z" /><Line w={3.200} d="M0-60v13c0 15-19 18-22 7-1-8 10-11 13-4M0-47c0 15 19 18 22 7 1-8-10-11-13-4M0-20v7M-6-16l6 5 6-5" />
    </At>
  </>
)
const Bowl = ({x}: {x: number}) => <At x={x}><B c="#fbfaf5" d="M-23-24h46c0 12-7 19-14 21v3h-18v-3c-7-2-14-9-14-21z" /><ellipse cy="-24" rx="23" ry="4.600" fill="#e3eef0" /><ellipse cy="-23.500" rx="18.500" ry="3.200" fill="#b8651f" /><Line c="#17608f" w={2} d="M-20-14q5-6 10 0t10 0 10 0 10 0" /></At>
const Tulip = ({x, y, r}: {x: number; y: number; r: number}) => <g transform={`translate(${x} ${y}) rotate(${r})`}><path fill="#e2442f" d="M0 8c-12 0-16-11-13-27 5 1 9 4 13 9 4-5 8-8 13-9 3 16-1 27-13 27z" /><path fill="#ffb199" opacity=".7" d="M-9 1c-3-5-3-11-2-17 3 1 6 3 7 6-3 3-5 7-5 11z" /></g>
const Tea = () => (
  <>
    <Shade x={86} w={50} /><Shade x={196} w={56} /><Shade x={306} w={28} />
    <At x={196} y={132}><circle r="38" fill="#d98a35" /><circle r="38" fill="url(#p-round)" /><circle r="27" fill="#eeb560" /><circle r="27" fill="none" stroke="#c0732a" strokeWidth="2.400" />
      {[0, 60, 120, 180, 240, 300].map(a => <g key={a} transform={`rotate(${a})`} fill="#a85f20"><circle cy="-18" r="2" /><circle cx="4" cy="-11" r="1.700" /><circle cx="-4" cy="-11" r="1.700" /></g>)}<circle r="4.500" fill="#d98a35" /></At>
    <At x={86}>
      <Line c="#fbfaf5" w={10} d="M38-66c30-8 36 34 2 44" /><Line c="#17608f" w={2} o={.8} d="M42-70c30-4 32 40 0 51" /><B c="#fbfaf5" d="M-34-26c-20-2-24-24-36-40l12-6c10 12 14 18 30 16z" />
      <B c="#fbfaf5" d="M-24 0c-3 0-3-4 0-6-14-7-20-20-20-34 0-26 20-41 44-41s44 15 44 41c0 14-6 27-20 34 3 2 3 6 0 6z" /><B c="#fbfaf5" d="M-24-78c0-9 11-15 24-15s24 6 24 15z" /><circle cy="-97" r="6" fill="#17608f" />
      <path fill="#17608f" d="M-43-48q43 13 86 0l1 9q-44 13-88 0z" /><Line w={2} d="M-43-50q43 13 86 0M-44-37q44 13 88 0" /><Line c="#17608f" w={2.200} d="M0-30c0 14-18 16-20 6-1-7 9-9 11-3M0-30c0 14 18 16 20 6 1-7-9-9-11-3M-24-78q24 6 48 0" />
    </At>
    <Bowl x={160} /><Bowl x={222} />
    <At x={306}><Line c="#3f9a4f" w={4} d="M-3-52c-2-20-8-32-16-40M1-52c0-22 1-38 2-54M5-52c3-18 9-28 17-34" /><path fill="#57b35f" d="M-4-48c-16-8-24-20-26-36 14 6 24 18 28 34zM6-48c14-6 22-16 26-32-14 4-24 16-28 30z" /><Tulip x={-21} y={-98} r={-14} /><Tulip x={3} y={-114} r={2} /><Tulip x={25} y={-92} r={16} />
      <B c="#1f8f97" d="M-19 0c-9-8-12-18-9-29 3-9 12-13 14-24h28c2 11 11 15 14 24 3 11 0 21-9 29z" /><Line w={2} d="M-28-26q28 9 56 0M-15-49h30" /></At>
  </>
)
const STILL: Record<Group, () => ReactNode> = {basics: Books, faith: Lanterns, purity: Water, prayer: Rugs, pillars: Dates, daily: Tea}

/** Полка: ниша в стене и вещи на доске. */
export function Still({group}: {group: Group}) {
  const Things = STILL[group]
  return (
    <svg className="still" viewBox="0 0 360 170" aria-hidden="true">
      <path className="niche" d="M10 170V84C10 30 112 44 180 4c68 40 170 26 170 80v86z" /><path className="niche-in" d="M24 170V88C24 42 118 56 180 20c62 36 156 22 156 68v82z" />
      <Things />
    </svg>
  )
}
