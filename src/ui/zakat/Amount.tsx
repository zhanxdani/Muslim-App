'use client'
import {useLayoutEffect, useRef, type CSSProperties} from 'react'
import {retype, type Pasted} from '@/zakat/number'

type Props = {id?: string; label?: string; hint?: string; unit?: string; value: string; onChange: (text: string) => void; parts?: 0 | 2; digits?: number; kind?: Pasted}
/** Поле для числа: тысячи раздвигаются сами, а каретка остаётся у той же цифры. */
export function Amount({id, label, hint, unit, value, onChange, parts = 2, digits, kind = 'sum'}: Props) {
  const box = useRef<HTMLInputElement>(null), caret = useRef<number | null>(null)
  function take(el: HTMLInputElement, how: Partial<InputEvent>) {
    const typed = el.value, at = el.selectionStart ?? typed.length, type = how.inputType ?? 'insertFromPaste'
    const pasted = /Paste|Drop|Replacement/.test(type) || typed.length - value.length > 1 || (type === 'insertText' && (how.data?.length ?? 0) > 1)
    let next = retype(typed, at, parts, digits, pasted ? kind : undefined)
    // стёрли только пробел между тысячами: человек хотел стереть цифру за ним
    const back = type === 'deleteContentBackward' ? 1 : 0
    if (next.text === value && (back || type === 'deleteContentForward')) next = retype(typed.slice(0, Math.max(0, at - back)) + typed.slice(at + 1 - back), Math.max(0, at - back), parts, digits)
    // число прежнее: React не перерисует поле и уведёт каретку в конец, поэтому ставим её сами
    if (next.text === value) { el.value = value; el.setSelectionRange(next.at, next.at); return }
    caret.current = next.at
    onChange(next.text)
  }
  // на медленной связи человек успевает напечатать число раньше, чем страница проснулась
  useLayoutEffect(() => { if (box.current?.value && !value) take(box.current, {}) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (caret.current !== null && document.activeElement === box.current) box.current!.setSelectionRange(caret.current, caret.current); caret.current = null })
  return (
    <span className="zak-in" style={{'--unit': unit?.length ?? 0} as CSSProperties}>
      <input id={id} ref={box} type="text" inputMode={parts ? 'decimal' : 'numeric'} autoComplete="off" enterKeyHint="done" aria-label={label} aria-describedby={hint} value={value} onChange={e => take(e.target, e.nativeEvent as InputEvent)} />
      {unit && <span aria-hidden="true">{unit}</span>}
    </span>
  )
}
