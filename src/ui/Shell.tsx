import type {ReactNode} from 'react'
import {t} from '@/i18n/ru'
import {SkyClock} from './scene/useSky'

/** Экран с меню. Само меню лежит в общей раскладке и при переходах не пересоздаётся. Внутри сначала полоса неба SkyBand, потом содержимое в .wrap. sky: у экрана своё небо. */
export function Shell({sky, children}: {sky?: 'isha'; children: ReactNode}) {
  return (
    <div className="shell" data-sky={sky}>
      <a className="skip" href="#main">{t.skip}</a>
      <SkyClock />
      <main id="main">{children}</main>
    </div>
  )
}
