import {ViewTransition, type ReactNode} from 'react'
import {t} from '@/i18n/ru'
import {Nav, type Tab} from './Nav'
import {SkyClock} from './scene/useSky'
import {UpdateBar} from './Updates'

/** Экран с меню. Внутри сначала полоса неба SkyBand, потом содержимое в .wrap. sky: у экрана своё небо, и меню поверх него берёт те же цвета. */
const MOVE = {right: 'go-right', left: 'go-left', in: 'still', out: 'still', default: 'soft'}

export function Shell({active, sky, children}: {active?: Tab; sky?: 'isha'; children: ReactNode}) {
  return (
    <ViewTransition enter={MOVE} exit={MOVE} default="none"><div className="shell" data-sky={sky}>
      <a className="skip" href="#main">{t.skip}</a>
      <UpdateBar />
      <SkyClock />
      <main id="main">{children}</main>
      <Nav active={active} />
    </div></ViewTransition>
  )
}
