import type {Metadata} from 'next'
import {t} from '@/i18n/ru'
import {InstallPage} from '@/ui/install/InstallPage'
import {Shell} from '@/ui/Shell'
export const metadata: Metadata = {title: t.install.title, description: t.install.text}
export default function Page() {
  return <Shell active="profile"><InstallPage /></Shell>
}
