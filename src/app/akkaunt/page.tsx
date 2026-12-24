import type {Metadata} from 'next'
import {config} from '@/config'
import {loadContent} from '@/content/load'
import {t} from '@/i18n/ru'
import {AccountScreen} from '@/ui/AccountScreen'

export const metadata: Metadata = {title: t.account.title}
export default function AccountPage() {
  return <AccountScreen cub={loadContent(config.mode).art['hero-cub']} />
}
