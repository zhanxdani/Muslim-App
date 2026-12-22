import type {Metadata, Viewport} from 'next'
import type {ReactNode} from 'react'
import '@fontsource-variable/onest/wght.css'
import '@fontsource-variable/nunito/wght.css'
import '@fontsource/scheherazade-new/arabic-500.css'
import '@/ui/looks.css'
import {config} from '@/config'
import {lookScript} from '@/ui/LookProvider'

export const metadata: Metadata = {
  title: {default: config.name, template: `%s · ${config.name}`},
  description: config.description,
  robots: config.mode === 'preview' ? {index: false, follow: false} : undefined,
}
export const viewport: Viewport = {width: 'device-width', initialScale: 1, viewportFit: 'cover'}

export default function Layout({children}: {children: ReactNode}) {
  return (
    <html lang="ru" data-look="playful" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{__html: lookScript}} /></head>
      <body>{children}</body>
    </html>
  )
}
