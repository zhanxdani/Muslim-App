'use client'
import {useLayoutEffect, useRef, useState} from 'react'

/**
 * Поле поиска. На медленной связи человек успевает напечатать слово раньше, чем страница проснулась: берём его из самого поля.
 * inAddress: запрос живёт в адресе, и кнопка «назад» возвращает к тем же ответам.
 */
export function useAsked(inAddress = true) {
  const [q, setQ] = useState(''), box = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    const typed = box.current?.value || (inAddress ? new URLSearchParams(location.search).get('q') : '')
    if (typed) setQ(typed)
  }, [inAddress])
  const ask = (text: string) => { setQ(text); if (inAddress) history.replaceState(history.state, '', text.trim() ? `?q=${encodeURIComponent(text)}` : location.pathname) }
  return {q, ask, box}
}
