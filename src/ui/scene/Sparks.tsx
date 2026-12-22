import type {CSSProperties} from 'react'

const COLORS = ['#ffc53d', '#ff7a45', '#7fe0dc', '#fff']
/** Восьмиконечные звёзды взлетают один раз, когда урок пройден. */
export const Sparks = () => (
  <div className="sparks playful-only" aria-hidden="true">
    {Array.from({length: 18}, (_, i) => <i key={i} style={{'--a': `${4 + ((i * 53) % 92)}%`, '--s': `${10 + ((i * 7) % 13)}px`, '--c': COLORS[i % 4], '--d': `${((i * 37) % 90) / 100}s`, '--dx': `${((i * 29) % 70) - 35}px`, '--dy': `${120 + ((i * 41) % 130)}px`} as CSSProperties} />)}
  </div>
)
