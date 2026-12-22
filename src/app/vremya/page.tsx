import type {Metadata} from 'next'
import {t} from '@/i18n/ru'
import {Shell} from '@/ui/Shell'
import {TimesPage} from '@/ui/Times'
export const metadata: Metadata = {title: t.times.title}
export default function Page() {
  return <Shell active="times"><h1>{t.times.title}</h1><TimesPage /></Shell>
}
