import type {Metadata} from 'next'
import {t} from '@/i18n/ru'
import {LookSwitch} from '@/ui/LookSwitch'
import {Shell} from '@/ui/Shell'
export const metadata: Metadata = {title: t.profile.title}
export default function Profile() {
  return <Shell active="profile"><h1>{t.profile.title}</h1><LookSwitch /></Shell>
}
