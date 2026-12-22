'use client'
import {useState} from 'react'
import {config} from '@/config'
import {t} from '@/i18n/ru'

/** Пока адреса для сообщений нет, копирует номер места, где ошибка. */
export function Report({place}: {place: string}) {
  const [said, setSaid] = useState<{place: string; text: string} | null>(null)
  if (config.feedbackUrl) return <a className="link small" href={config.feedbackUrl}>{t.report.button}</a>
  const copy = async () => {
    try { await navigator.clipboard.writeText(place); setSaid({place, text: t.report.copied}) }
    catch { setSaid({place, text: t.report.failed(place)}) }
  }
  return (
    <div>
      <button type="button" className="link small" onClick={copy}>{t.report.button}</button>
      <p className="small soft" aria-live="polite">{said?.place === place && said.text}</p>
    </div>
  )
}
