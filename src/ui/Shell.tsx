import {ViewTransition, type ReactNode} from 'react'
import {t} from '@/i18n/ru'
import {Nav, type Tab} from './Nav'
import {SkyClock} from './scene/useSky'
import {UpdateBar} from './Updates'

/** Экран с меню. Внутри сначала полоса неба SkyBand, потом содержимое в .wrap. */
export function Shell({active, children}: {active?: Tab; children: ReactNode}) {
  return (
    <ViewTransition enter="page" exit="page" default="none"><div className="shell">
      <a className="skip" href="#main">{t.skip}</a>
      <UpdateBar />
      <SkyClock />
      <main id="main">{children}</main>
      <Nav active={active} />
    </div></ViewTransition>
  )
}
