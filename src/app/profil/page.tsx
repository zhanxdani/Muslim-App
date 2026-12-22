import type {Metadata} from 'next'
import {t} from '@/i18n/ru'
import {Profile} from '@/ui/Profile'
import {Shell} from '@/ui/Shell'
export const metadata: Metadata = {title: t.profile.title}
export default function ProfilePage() {
  return <Shell active="profile"><h1>{t.profile.title}</h1><Profile /></Shell>
}
