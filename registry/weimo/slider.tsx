import type { CSSProperties } from 'react'

import './_internal/theme.css'
import styles from './slider.module.css'

/* Adapted from weimo-ui-core 0.4.0 · controls/slider.
MIT License

Copyright (c) 2025 jiaowenjun

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
export type SliderProps = {
  ariaLabel: string
  min: number
  max: number
  step?: number
  value: number
  onValueChange: (value: number) => void
  disabled?: boolean
  name?: string
  form?: string
}

export function Slider({
  ariaLabel,
  min,
  max,
  step = 1,
  value,
  onValueChange,
  disabled,
  name,
  form,
}: SliderProps) {
  const start = Number.isFinite(min) ? min : 0
  const end = Number.isFinite(max) && max > start ? max : start
  const increment = Number.isFinite(step) && step > 0 ? step : 1
  const span = end - start
  const bounded = Number.isFinite(value) ? Math.min(end, Math.max(start, value)) : start
  // The step grid starts at min. Keep the last stop inside a non-divisible range.
  const stops = span / increment
  const last = Math.floor(stops + Number.EPSILON * stops)
  const offset = (bounded - start) / increment
  const index = Math.min(last, Math.round(offset + Number.EPSILON * offset))
  const current = Number((start + index * increment).toPrecision(15))
  const fill = span ? (current - start) / span : 0

  return (
    <div data-wm-ui="" className={styles.slider} style={{ '--wm-slider-fill': fill } as CSSProperties}>
      <input
        aria-label={ariaLabel}
        className={styles.input}
        type="range"
        name={name}
        form={form}
        disabled={disabled || !span}
        min={start}
        max={end}
        step={increment}
        value={current}
        onChange={(event) => onValueChange(event.currentTarget.valueAsNumber)}
      />
      <div aria-hidden="true" className={styles.track}>
        <div className={styles.indicator} />
      </div>
      <div aria-hidden="true" className={styles.thumb} />
    </div>
  )
}
