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
import {config} from '@/config'
import {bootScript} from '@/progress/boot'
import {Offline} from '@/ui/Offline'
import {Shapes} from '@/ui/scene/Shapes'

export const metadata: Metadata = {
  title: {default: config.name, template: `%s · ${config.name}`},
  description: config.description,
  appleWebApp: {capable: true, title: config.name, statusBarStyle: 'default'},
  icons: {icon: [{url: '/icon.svg', type: 'image/svg+xml'}, {url: '/icon-192.png', sizes: '192x192'}], apple: '/apple-icon.png'},
  robots: config.mode === 'preview' ? {index: false, follow: false} : undefined,
}
export const viewport: Viewport = {width: 'device-width', initialScale: 1, viewportFit: 'cover'}

export default function Layout({children}: {children: ReactNode}) {
  return (
    <html lang="ru" data-look="playful" data-sky="day" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{__html: bootScript}} /></head>
      <body><Shapes />{children}<Offline /></body>
    </html>
  )
}
