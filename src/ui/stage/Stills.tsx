import {Kaaba} from '../qibla/Kaaba'
import {Moon} from '../Moon'
import type {ModelName} from './list'

/** Плоский рисунок модели: стоит на её месте, пока объём не готов, и на кнопках выбора. Луне нужен день. */
export function Still({model, date = '2027-02-10'}: {model: ModelName; date?: string}) {
  if (model === 'moon') return <Moon seas date={date} />
  if (model === 'kaaba') return <svg viewBox="-40 -38 80 78" aria-hidden="true"><Kaaba /></svg>
  if (model === 'mosque') return <svg viewBox="-150 -214 300 226" aria-hidden="true"><use href="#p-mosque" /></svg>
  if (model === 'rehal') return (
    <svg viewBox="0 0 120 100" aria-hidden="true">
      <path d="M28 48l56 46M92 48L36 94" fill="none" stroke="#a8683a" strokeWidth="9" strokeLinecap="round" /><path d="M92 48L36 94" fill="none" stroke="#8f5630" strokeWidth="9" strokeLinecap="round" />
      <path d="M60 58L16 43M60 58l44-15" fill="none" stroke="var(--dome,#1f9c9c)" strokeWidth="5" strokeLinecap="round" />
      <path d="M60 54L18 40V14l42 14z" fill="#fbf5e3" /><path d="M60 54l42-14V14L60 28z" fill="#efe6cc" />
      <path d="M54 46L24 36V21l30 10zM66 46l30-10V21L66 31z" fill="none" stroke="#e9b949" strokeWidth="1.200" />
    </svg>
  )
  return (
    <svg viewBox="0 0 60 100" aria-hidden="true">
      <circle cx="30" cy="9" r="5" fill="none" stroke="#e9b949" strokeWidth="2.400" /><path d="M11 42Q30 4 49 42z" fill="#e9b949" />
      <path d="M14 42h32l-3 42H17z" fill="#ffd27a" /><path d="M24 42l1 42M36 42l-1 42" stroke="#c9952a" strokeWidth="1.600" />
      <path d="M13 41h34v6H13zM16 78h28v6H16z" fill="var(--tile,#1c7f8c)" /><path d="M12 84h36l-4 11H16z" fill="#b98a22" />
    </svg>
  )
}
