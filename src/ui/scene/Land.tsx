/* Пейзаж приложения. Людей, животных и надписей здесь нет, это оформление, а не учебный рисунок.
   Все цвета берутся из неба (см. scene.css), поэтому одна картинка живёт и на рассвете, и ночью. */
import type {ReactNode} from 'react'

/** Мечеть с порталом и двумя минаретами. Точка (0,0): середина порога. */
export function Mosque() {
  return (
    <g>
      <path fill="var(--wall-d)" d="M-104 0v-66h208V0z" />
      <path fill="var(--wall)" d="M-104 0v-66h166V0z" />
      <g fill="var(--dome)"><path d="M-96-66c0-25 24-27 29-42 5 15 29 17 29 42z" /><path d="M38-66c0-25 24-27 29-42 5 15 29 17 29 42z" /></g>
      <path fill="var(--dome-d)" d="M67-108c5 15 29 17 29 42H76c0-17-3-30-9-42zM-67-108c5 15 29 17 29 42h-20c0-17-3-30-9-42z" />
      <path fill="var(--wall)" d="M-46-66v-24h92v24z" /><path fill="var(--wall-d)" d="M18-66v-24h28v24z" />
      <path fill="var(--dome)" d="M-52-90c-6-44 40-50 52-80 12 30 58 36 52 80z" />
      <path fill="var(--dome-d)" d="M0-170c12 30 58 36 52 80H24c6-34-8-58-24-80z" />
      <path fill="var(--dome-l)" d="M-38-98c-2-26 18-36 28-50-6 16-14 26-14 50z" opacity=".5" />
      <path stroke="var(--gold)" strokeWidth="3" strokeLinecap="round" d="M0-170v-18M-67-108v-9M67-108v-9" />
      <path fill="var(--gold)" d="M4-201a9 9 0 1 0 4 14 7 7 0 1 1-4-14z" />
      <path fill="var(--wall-l)" d="M-34 0v-78h68V0z" /><path fill="var(--tile)" d="M-27 0v-40c0-16 18-18 27-31 9 13 27 15 27 31V0z" />
      <path fill="var(--glow)" d="M-16 0v-32c0-11 11-12 16-21 5 9 16 10 16 21V0z" />
      <g fill="var(--glow)"><path d="M-86-18v-20c0-7 6-8 9-13 3 5 9 6 9 13v20zM-60-18v-20c0-7 6-8 9-13 3 5 9 6 9 13v20zM42-18v-20c0-7 6-8 9-13 3 5 9 6 9 13v20zM68-18v-20c0-7 6-8 9-13 3 5 9 6 9 13v20z" /></g>
      <path stroke="var(--tile)" strokeWidth="4" d="M-104-62h70M34-62h70M-46-88h92" />
      {[-126, 126].map(x => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path fill="var(--wall)" d="M-9 0v-148H9V0z" /><path fill="var(--wall-d)" d="M2 0v-148h7V0z" />
          <path fill="var(--tile)" d="M-9-52H9v6H-9zM-9-100H9v6H-9z" /><path fill="var(--wall-l)" d="M-14-148h28v8h-28z" />
          <path fill="var(--glow)" d="M-6-150v-18H6v18z" /><path fill="var(--dome)" d="M-10-168c0-15 8-17 10-28 2 11 10 13 10 28z" /><path stroke="var(--gold)" strokeWidth="2.500" strokeLinecap="round" d="M0-196v-10" />
        </g>
      ))}
    </g>
  )
}
export function Spruce({x, y, k = 1}: {x: number; y: number; k?: number}) {
  return <g transform={`translate(${x} ${y}) scale(${k})`}><path fill="var(--trunk)" d="M-3 0v-12h6V0z" /><path fill="var(--spruce)" d="M0-92 13-60H7L20-34h-7L25-9h-50l12-25h-7L-7-60h-6z" /><path fill="var(--spruce-d)" d="M0-92 13-60H7L20-34h-7L25-9H5z" /></g>
}
export function Yurt({x, y, k = 1}: {x: number; y: number; k?: number}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path fill="var(--wall)" d="M-46 0v-32h92V0z" /><path fill="var(--wall-d)" d="M16 0v-32h30V0z" /><path fill="var(--wall-l)" d="M-52-30C-44-58-18-66-10-68h20c8 2 34 10 42 38z" /><path fill="var(--wall-d)" d="M4-68h6c8 2 34 10 42 38H26C24-50 14-62 4-68z" />
      <path fill="var(--wool)" d="M-49-34h98l2 7H-51z" /><path stroke="var(--gold)" strokeWidth="2" strokeDasharray="3 6" d="M-48-30.500h96" /><path fill="var(--trunk)" d="M-10-72h20v5h-20z" /><path fill="var(--wool)" d="M-11 0v-27h22V0z" /><path fill="var(--glow)" d="M-7 0v-23H7V0z" />
    </g>
  )
}

const WIDE = {viewBox: '0 0 1440 620', preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': true} as const
/** Горы, лес, луг, мечеть. Главное собрано в середине, чтобы на телефоне не обрезалось. */
export function Land() {
  return (
    <svg {...WIDE} className="land">
      <path fill="var(--m1)" d="M0 400 96 312l70 40 118-92 88 38 70-52 118 118 92-80 108 96 96-120 102 130 84-70 118 112 104-136 90 84 86-60v320H0z" />
      <path fill="var(--snow)" d="m284 260 40 17-17 3-11 11-16-10-22 5zM96 312l30 17-20 1-12 11-16-11zM848 260l36 46-21-5-16 18-17-17-15 3zM1254 292l42 39-24-1-16 16-14-15-22 6z" opacity=".85" />
      <path fill="var(--m2)" d="M0 470 130 372l92 70 150-150 58 50 74-84 96 116 60-40 124 110 90-92 120 104 128-140 112 118 90-60 116 96v200H0z" />
      <path fill="var(--m2-d)" d="M504 258l96 116 60-40 124 110v60H560l20-110-52-50zM372 292l58 50-20 60-40-20zM1122 316l112 118 90-60 116 96v60h-250l-20-90-60-60z" />
      <path fill="var(--snow)" d="m504 258 60 72-26-8-14 28-24-26-30 22 6-44-26 12zM372 292l40 35-20-3-14 20-18-18-26 6zM1122 316l50 53-26-6-16 22-20-22-30 10zM874 352l34 30-20 0-12 14-16-16-14 3z" />
      <path fill="var(--forest)" d="M0 500l22-34 16 24 20-38 22 34 18-28 20 30 24-42 22 38 18-24 22 30 24-36 20 32 20-22 24 26 22-34 24 34 20-24 22 26 24-30 20 26 26-20 24 22 30-14 60 12h200l40-8 26-20 22 20 24-30 20 26 22-26 24 32 22-36 20 30 22-22 22 24 24-38 20 32 22-28 24 30 22-40 24 36 20-26 22 28 24-34 20 30 24-24 20 20v120H0z" />
      <path fill="var(--h1)" d="M0 516c140-46 300-52 460-30 180 24 330 22 500-4 180-28 340-18 480 26v112H0z" />
      <g transform="translate(636 520) scale(.98)"><Mosque /></g>
      <Yurt x={1120} y={528} k={.92} /><Yurt x={1222} y={546} k={.66} /><Yurt x={300} y={520} k={.6} />
      <path fill="var(--h2)" d="M0 552c170-40 330-30 470-14 90 10 160-22 250-18 220 10 480 40 720 6v94H0z" />
      <path fill="var(--road)" d="M628 520h17c4 14 40 22 34 40-8 20-70 28-90 60h-74c18-36 92-46 104-66 8-14 7-22 9-34z" opacity=".9" />
      <Spruce x={420} y={556} k={.86} /><Spruce x={376} y={568} k={1.1} /><Spruce x={450} y={574} k={.6} /><Spruce x={800} y={538} k={.6} /><Spruce x={952} y={552} k={.7} /><Spruce x={1010} y={564} k={1.05} /><Spruce x={1052} y={574} k={.74} /><Spruce x={1370} y={566} k={1.1} /><Spruce x={1330} y={574} k={.76} /><Spruce x={86} y={572} k={1.15} /><Spruce x={140} y={578} k={.76} /><Spruce x={208} y={572} k={.94} />
      <path fill="var(--h3)" d="M0 588c200-26 420-10 640 2 260 14 520 8 800-18v48H0z" />
    </svg>
  )
}
/** Горная река: оформление ступени «Чистота». */
export function River() {
  return (
    <svg viewBox="0 0 720 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="land">
      <path fill="var(--m1)" d="M0 220 90 130l70 50L300 40l120 130 70-50 100 90 60-50 70 60v180H0z" /><path fill="var(--snow)" d="m300 40 50 54-26-5-20 20-20-22-28 12zM90 130l28 20-20 0-12 12-12-14z" />
      <path fill="var(--m2)" d="M0 268 120 176l90 70 90-66 60 66 100-84 120 96 70-40 70 50v150H0z" /><path fill="var(--forest)" d="M0 280l18-26 16 20 20-32 20 30 16-22 22 30 20-34 22 32 18-22 24 32h70l60 4h70l24-10 18-24 22 26 20-34 22 30 18-20 22 28 24-36 20 32 20-20 24 24v40H0z" />
      <path fill="var(--h1)" d="M0 292c200-34 500-30 720-6v114H0z" /><path fill="var(--water)" d="M352 276c22 12-40 22-20 38 24 18 110 20 96 48-8 16-40 26-60 38H168c40-30 160-36 160-56 0-18-70-22-62-42 8-18 60-20 72-26z" /><path fill="none" stroke="var(--foam)" strokeWidth="4" strokeLinecap="round" strokeDasharray="26 34" d="M330 296c10 20 90 26 84 54-4 18-80 24-120 48M300 330c40 10 40 24 0 36-30 10-60 18-76 30" opacity=".8" />
      <g fill="var(--stone)"><ellipse cx="238" cy="352" rx="26" ry="13" /><ellipse cx="452" cy="346" rx="30" ry="14" /><ellipse cx="414" cy="304" rx="16" ry="8" /></g><g fill="var(--stone-l)"><ellipse cx="233" cy="348" rx="17" ry="7" /><ellipse cx="446" cy="341" rx="19" ry="7" /></g>
      <Spruce x={118} y={350} k={1.2} /><Spruce x={70} y={366} k={.86} /><Spruce x={590} y={346} k={1.1} /><Spruce x={640} y={362} k={1.4} /><Spruce x={548} y={334} k={.66} />
    </svg>
  )
}
/** Только дальние горы и луг: под текстом и временем намаза. */
export function Hills() {
  return (
    <svg viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="land hills">
      <path fill="var(--m1)" d="M0 150 120 70l84 52L330 20l104 104 96-52 130 84 110-92 118 88 130-120 120 112 96-60 206 96v90H0z" /><path fill="var(--snow)" d="m330 20 42 42-22-4-16 18-18-18-30 8zM1018 32l44 41-24-2-16 18-16-18-24 6zM770 64l30 22-18 0-12 12-14-13-14 3z" opacity=".9" />
      <path fill="var(--m2)" d="M0 196 160 112l100 62 130-74 150 88 140-66 160 70 150-84 130 70 120-56 200 80v50H0z" />
      <path fill="var(--h1)" d="M0 200c200-36 420-22 680-6 270 16 520 4 760-22v68H0z" /><g transform="translate(724 204) scale(.34)"><Mosque /></g>
      <Spruce x={560} y={214} k={.5} /><Spruce x={584} y={218} k={.34} /><Spruce x={884} y={214} k={.46} /><Spruce x={250} y={214} k={.5} /><Spruce x={226} y={218} k={.36} /><Spruce x={1190} y={212} k={.5} /><Spruce x={1220} y={216} k={.36} />
      <path fill="var(--h2)" d="M0 220c260-18 500-8 740 0s480-2 700-14v34H0z" />
    </svg>
  )
}
const STARS = [[60, 40, 2], [180, 120, 1.4], [260, 60, 1.8], [340, 150, 1.2], [430, 34, 1.6], [520, 96, 2.2], [610, 46, 1.3], [690, 130, 1.7], [780, 70, 1.4], [860, 28, 2], [930, 140, 1.3], [1010, 62, 1.8], [1100, 110, 1.4], [1190, 40, 1.7], [1290, 90, 2.1], [1380, 140, 1.4], [120, 210, 1.2], [470, 200, 1.3], [830, 190, 1.2], [1240, 200, 1.4], [560, 170, 1.1], [980, 210, 1.5], [310, 230, 1.1], [1060, 180, 1]] as const
/** Небо со светилом. children стоят поверх. */
export function SkyBand({land = 'hills', className = '', sky, children}: {land?: 'land' | 'hills' | 'river' | 'none'; className?: string; sky?: string; children?: ReactNode}) {
  return (
    <div className={`sky ${className}`} data-sky={sky}>
      <svg className="stars" viewBox="0 0 1440 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true">{STARS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}</svg>
      <span className="orb" aria-hidden="true" />
      {land === 'land' ? <Land /> : land === 'hills' ? <Hills /> : land === 'river' ? <River /> : null}
      {children}
    </div>
  )
}
