'use client'
import type {ReactNode} from 'react'
import {useBlob} from './move/useBlob'
/** Выбор одного из нескольких: обычные радиокнопки, поэтому работает и с клавиатуры. */
export function Choice<T extends string>({name, legend, value, options, onChange}: {name: string; legend: ReactNode; value: T | null; options: [T, string][]; onChange: (v: T) => void}) {
  const [box, blob] = useBlob<HTMLDivElement>(value)
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div className="track" ref={box}>
        <i className="blob" ref={blob} />
        {options.map(([v, label]) => (
          <label key={v} data-on={value === v ? '' : undefined}>
            <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
