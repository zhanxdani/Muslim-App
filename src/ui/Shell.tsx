import type {ReactNode} from 'react'
import {t} from '@/i18n/ru'
import {Nav, type Tab} from './Nav'
import {UpdateBar} from './Updates'

export function Shell({active, children}: {active?: Tab; children: ReactNode}) {
  return (
    <div className="shell">
      <a className="skip" href="#main">{t.skip}</a>
      <UpdateBar />
      <main id="main" className="page">{children}</main>
      <Nav active={active} />
    </div>
  )
}
