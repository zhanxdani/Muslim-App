'use client'
import type {ReactNode} from 'react'
/** Выбор одного из нескольких: обычные радиокнопки, поэтому работает и с клавиатуры. */
export function Choice<T extends string>({name, legend, value, options, onChange}: {name: string; legend: ReactNode; value: T | null; options: [T, string][]; onChange: (v: T) => void}) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div>
        {options.map(([v, label]) => (
          <label key={v}>
            <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
