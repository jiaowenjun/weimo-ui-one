import { useLayoutEffect, useRef, type ReactNode } from 'react'
import './_internal/theme.css'
import styles from './switch.module.css'

/* Adapted from weimo-ui-core 0.4.0 · controls/labeled-switch and primitives/switch.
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
export type SwitchProps = {
  ariaLabel: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  labelOn?: ReactNode
  labelOff?: ReactNode
  disabled?: boolean
  required?: boolean
  name?: string
  value?: string
  form?: string
}

export function Switch({
  ariaLabel,
  checked,
  onCheckedChange,
  labelOn,
  labelOff,
  disabled,
  required,
  name,
  value,
  form,
}: SwitchProps) {
  const input = useRef<HTMLInputElement>(null)
  const label = checked ? labelOn : labelOff
  // A native form reset must not silently override the controlled state.
  useLayoutEffect(() => {
    if (input.current) input.current.defaultChecked = checked
  }, [checked])

  return (
    <span data-wm-ui="" className={styles.root}>
      {label != null && <span className={styles.label}>{label}</span>}
      <span className={styles.control}>
        <input
          ref={input}
          type="checkbox"
          role="switch"
          className={styles.input}
          aria-label={ariaLabel}
          checked={checked}
          disabled={disabled}
          required={required}
          name={name}
          value={value}
          form={form}
          onChange={(event) => onCheckedChange(event.currentTarget.checked)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            if (!event.repeat) event.currentTarget.click()
          }}
        />
        <span aria-hidden="true" className={styles.track}>
          <span className={styles.thumb} />
        </span>
      </span>
    </span>
  )
}
