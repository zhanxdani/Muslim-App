'use client'
import {useState, type ChangeEvent} from 'react'
import {t} from '@/i18n/ru'
import {exportProgress, importProgress, updateProgress, useProgress, type Progress} from '@/progress/store'
import {localDay} from '@/progress/streak'

/** Перенос прогресса файлом: учётных записей нет, другой копии у нас тоже нет. */
export function Transfer() {
  const [p] = useProgress(), [found, setFound] = useState<Progress | null>(null), [said, setSaid] = useState('')
  const save = () => {
    const url = URL.createObjectURL(new Blob([exportProgress(p)], {type: 'application/json'}))
    Object.assign(document.createElement('a'), {href: url, download: `put-${localDay()}.json`}).click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
  const open = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target, file = input.files?.[0]
    if (!file) return
    const got = file.size < 2_000_000 ? importProgress(await file.text().catch(() => '')) : null
    input.value = '' // чтобы тот же файл можно было выбрать ещё раз
    setFound(got)
    setSaid(got ? '' : t.transfer.bad)
  }
  const replace = () => { updateProgress(() => ({...found!, met: true})); setFound(null); setSaid(t.transfer.done) }
  return (
    <section className="card" aria-labelledby="transfer">
      <h2 id="transfer">{t.transfer.title}</h2>
      <p>{t.transfer.text}</p>
      <div className="pair">
        <button type="button" className="btn quiet" onClick={save}>{t.transfer.save}</button>
        <label className="btn quiet file">{t.transfer.load}<input type="file" accept=".json,application/json" onChange={open} /></label>
      </div>
      {found && (
        <div role="alertdialog" aria-labelledby="replace" className="note">
          <p id="replace">{t.transfer.ask(Object.keys(found.done).length, found.xp)}</p>
          <div className="pair">
            <button type="button" className="btn" onClick={replace} autoFocus>{t.transfer.yes}</button>
            <button type="button" className="btn quiet" onClick={() => setFound(null)}>{t.transfer.no}</button>
          </div>
        </div>
      )}
      <p role="status">{said}</p>
    </section>
  )
}
