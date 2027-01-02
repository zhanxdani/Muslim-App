import type {ReactNode} from 'react'
import {config} from '@/config'
import {t} from '@/i18n/ru'

const l = t.install.label
/** Что нажать: вокруг кнопки стоит кольцо. Все рисунки повторяют слова рядом, поэтому от чтения вслух они скрыты. */
const Shot = ({kind, children}: {kind: string; children: ReactNode}) => <div className={`shot shot-${kind}`} aria-hidden="true">{children}</div>
const Line = ({d, fill}: {d: string; fill?: boolean}) => <svg viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
const SHARE = 'M12 15V3M8 6.500 12 3l4 3.500M8 10H6v11h12V10h-2', PLUS = 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 8v8M8 12h8', DOWN = 'M9 4H4v13h16v-4M8 21h8M17 2v8M13.500 7 17 10.500 20.500 7'
const DOTS = {x: 'M5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM19 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', y: 'M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'}
const Ours = ({tap}: {tap?: boolean}) => <span className="ours"><img src="/icon.svg" alt="" width="52" height="52" className={tap ? 'hit' : undefined} /><b>{config.name}</b></span>
const Grey = ({w}: {w: number}) => <div className="row-in"><i className="sq" /><i className="ln" style={{width: `${w}%`}} /></div>
const Item = ({icon, children}: {icon: string; children: ReactNode}) => <div className="row-in hit"><Line d={icon} /><span>{children}</span></div>

const Desk = () => <Shot kind="desk">{[0, 1].map(i => <i key={i} />)}<Ours tap />{[3, 4, 5, 6, 7].map(i => <i key={i} />)}</Shot>
const Ask = ({host}: {host: string}) => <Shot kind="ask"><div className="who"><img src="/icon.svg" alt="" width="44" height="44" /><span><b>{config.name}</b><small>{host}</small></span></div><div className="ends"><i className="ln" style={{width: '24%'}} /><b className="hit">{l.install}</b></div></Shot>

/** Рисунки к шагам: кусочек экрана с нужной кнопкой. host: адрес сайта, как его видно в строке. */
export const shots = (host: string) => ({
  ios: [
    <Shot key="1" kind="safari"><div className="pop"><Item icon={SHARE}>{l.share}</Item><Grey w={54} /></div><div className="adr"><u><Line d="M14 6l-6 6 6 6" /></u><span>{host}</span><u className="hit"><Line d={DOTS.x} fill /></u></div></Shot>,
    <Shot key="2" kind="list"><Grey w={46} /><Item icon={PLUS}>{l.home}</Item><Grey w={62} /></Shot>,
    <Shot key="3" kind="ask"><div className="ends"><i className="ln" style={{width: '30%'}} /><b className="hit">{l.add}</b></div><div className="who"><img src="/icon.svg" alt="" width="44" height="44" /><span><b>{config.name}</b><small>{host}</small></span></div><div className="sw"><span>{l.web}</span><i /></div></Shot>,
    <Desk key="4" />,
  ],
  android: [
    <Shot key="1" kind="chrome"><div className="adr"><span>{host}</span><u className="tabs">1</u><u className="hit"><Line d={DOTS.y} fill /></u></div><i className="ln" style={{width: '70%'}} /><i className="ln" style={{width: '45%'}} /></Shot>,
    <Shot key="2" kind="list"><Grey w={40} /><Item icon={DOWN}>{l.menu}</Item><Grey w={56} /></Shot>,
    <Ask key="3" host={host} />,
    <Desk key="4" />,
  ],
  desktop: [
    <Shot key="1" kind="chrome"><div className="adr"><u><Line d="M14 6l-6 6 6 6" /></u><span>{host}<u className="hit"><Line d={DOWN} /></u></span></div><i className="ln" style={{width: '70%'}} /><i className="ln" style={{width: '45%'}} /></Shot>,
    <Ask key="2" host={host} />,
  ],
})

/** Телефон над холмами: значок «Путь» прилетает на своё место среди других. */
export const Handset = () => (
  <div className="handset" aria-hidden="true">
    <div className="face">
      <svg viewBox="0 0 200 120" preserveAspectRatio="none"><path d="M0 62C34 30 62 34 96 60s70 26 104-6v66H0z" fill="var(--h1)" /><path d="M0 92c46-26 84-22 120-4s58 10 80-4v36H0z" fill="var(--h2)" /></svg>
      <b className="hour">{'12:45'}</b>
      <div className="grid">{[0, 1, 2, 3, 4].map(i => <i key={i} />)}<Ours />{[6, 7, 8, 9, 10, 11].map(i => <i key={i} />)}</div>
    </div>
  </div>
)
/** Маленький телефон для карточек на главной и в профиле. */
export const Mini = () => (
  <svg className="mini" viewBox="0 0 54 66" aria-hidden="true">
    <ellipse cx="27" cy="62" rx="16" ry="3" fill="#06323e" opacity=".18" />
    <rect x="9" y="2" width="36" height="59" rx="8" fill="#12303b" /><rect x="12" y="5" width="30" height="53" rx="5.500" fill="#7fd0e6" />
    <path d="M12 44c9-9 20-8 30 1v8a5.500 5.500 0 0 1-5.500 5H17.500A5.500 5.500 0 0 1 12 53z" fill="#6bb58a" />
    <g fill="#fff" opacity=".75"><rect x="15.500" y="11" width="6.500" height="6.500" rx="2" /><rect x="32" y="11" width="6.500" height="6.500" rx="2" /></g>
    <rect x="17" y="21" width="20" height="20" rx="5.500" fill="#0b7a84" /><path d="M27 24.500c4 2.600 6 5 6 8.300v3H21v-3c0-3.300 2-5.700 6-8.300z" fill="#eaf8fb" /><path d="M27 29c2.200 1.500 3.200 3 3.200 5v1.800h-6.400V34c0-2 1-3.500 3.200-5z" fill="#ffc53d" />
  </svg>
)
