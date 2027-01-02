import type {Metadata, Viewport} from 'next'
import type {ReactNode} from 'react'
import '@fontsource-variable/onest/wght.css'
import '@fontsource-variable/nunito/wght.css'
import '@fontsource/scheherazade-new/arabic-500.css'
import '@fontsource/kurale/400.css'
import '@/ui/scene/scene.css'
import '@/ui/looks.css'
import '@/ui/qibla/qibla.css'
import '@/ui/zakat/zakat.css'
import '@/ui/stage/stage.css'
import '@/ui/install/install.css'
import {config} from '@/config'
import {BASE, LANG} from '@/i18n/lang'
import {bootScript} from '@/progress/boot'
import {BackInPlace} from '@/ui/BackInPlace'
import {Nav} from '@/ui/Nav'
import {Offline} from '@/ui/Offline'
import {TopBar} from '@/ui/TopBar'
import {Curtain} from '@/ui/move/Curtain'
import {Shapes} from '@/ui/scene/Shapes'

export const metadata: Metadata = {
  title: {default: config.name, template: `%s · ${config.name}`},
  description: config.description,
  appleWebApp: {capable: true, title: config.name, statusBarStyle: 'default'},
  icons: {icon: [{url: `${BASE}/icon.svg`, type: 'image/svg+xml'}, {url: `${BASE}/icon-192.png`, sizes: '192x192'}], apple: `${BASE}/apple-icon.png`},
  manifest: `${BASE}/manifest.webmanifest`,
  robots: config.mode === 'preview' ? {index: false, follow: false} : undefined,
}
export const viewport: Viewport = {width: 'device-width', initialScale: 1, viewportFit: 'cover'}

export default function Layout({children}: {children: ReactNode}) {
  return (
    <html lang={LANG} data-look="playful" data-sky="day" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{__html: bootScript}} /></head>
      <body><Shapes />{children}<Nav /><Curtain /><BackInPlace /><TopBar /><Offline /></body>
    </html>
  )
}
