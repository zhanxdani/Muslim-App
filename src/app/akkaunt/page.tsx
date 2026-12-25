import type {Metadata} from 'next'
import {siteContent} from '@/content/site'
import {t} from '@/i18n/ru'
import {AccountScreen} from '@/ui/AccountScreen'

export const metadata: Metadata = {title: t.account.title}
export default function AccountPage() {
  return <AccountScreen cub={siteContent().art['hero-cub']} />
}
