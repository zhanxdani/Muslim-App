import Link from 'next/link'
import {t} from '@/i18n/ru'

export type Tab = 'path' | 'prayer' | 'quran' | 'times' | 'wiki' | 'profile'
const TABS: {id: Tab; href: string; icon: string}[] = [
  {id: 'path', href: '/', icon: 'M5 20c8 0 2-8 9-8s3-8 6-8M5 20h.01'},
  {id: 'prayer', href: '/namaz/', icon: 'M4 20v-7a8 8 0 0 1 16 0v7zM12 5V2M9 20v-4a3 3 0 0 1 6 0v4'},
  {id: 'quran', href: '/koran/', icon: 'M12 6.5C9.5 4.6 6.4 4 3 4v14c3.4 0 6.5.6 9 2.5 2.5-1.9 5.6-2.5 9-2.5V4c-3.4 0-6.5.6-9 2.5zM12 6.5v14'},
  {id: 'times', href: '/vremya/', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2'},
  {id: 'wiki', href: '/enciklopediya/', icon: 'M4 4h4v16H4zM8 4h4v16H8zM13.6 5l3.8-1 4 15.300-3.800 1z'},
  {id: 'profile', href: '/profil/', icon: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 4-6 8-6s8 2 8 6'},
]
export function Nav({active}: {active?: Tab}) {
  return (
    <nav className="nav" aria-label={t.nav.label}>
      <img src="/icon.svg" alt="" width="44" height="44" />
      {TABS.map(({id, href, icon}) => (
        <Link key={id} href={href} aria-current={id === active ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
          {t.nav[id]}
        </Link>
      ))}
    </nav>
  )
}
