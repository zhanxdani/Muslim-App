import type {Metadata} from 'next'
import {config} from '@/config'
import {loadContent} from '@/content/load'
import {plain} from '@/content/plain'
import {shelf} from '@/dua/shelves'
import {t} from '@/i18n/ru'
import {BeadsPlayer} from '@/ui/BeadsPlayer'
import {Solo} from '@/ui/Solo'

export const metadata: Metadata = {title: t.dua.beads}
export default function BeadsPage() {
  const rows = shelf(loadContent(config.mode).duas, 'zikr')
  if (!rows.length) return <Solo closeHref="/dua/" closeLabel={t.dua.closeBeads}><p className="card">{t.dua.soon}</p></Solo>
  return <BeadsPlayer rows={rows.map(d => ({...d, sources: plain(d.sources)}))} />
}
