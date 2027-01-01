import type { CSSProperties } from 'react'

import '../../../registry/weimo/_internal/theme.css'
import styles from './slider.module.css'

/* Adapted from weimo-ui-core 0.4.0 · controls/slider. Trial only.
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
export function Slider({
  ariaLabel,
  max,
  min,
  onValueChange,
  value,
}: {
  ariaLabel: string
  max: number
  min: number
  onValueChange: (value: number) => void
  value: number
}) {
  const fill = (value - min) / (max - min)

  return (
    <div data-wm-ui="" className={styles.slider} style={{ '--wm-slider-fill': fill } as CSSProperties}>
      <input
        aria-label={ariaLabel}
        className={styles.input}
        max={max}
        min={min}
        onChange={(event) => onValueChange(Number(event.target.value))}
        step={1}
        type="range"
        value={value}
      />
      <div aria-hidden="true" className={styles.track}>
        <div className={styles.indicator} />
      </div>
      <div aria-hidden="true" className={styles.thumb} />
    </div>
  )
}
