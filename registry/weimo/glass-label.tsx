import type { ComponentPropsWithoutRef } from 'react'
import { watchGlass } from './_internal/glass'
import glass from './_internal/glass.module.css'
import './_internal/theme.css'
import styles from './glass-label.module.css'

/* Adapted from weimo-ui-core 0.4.0 · surfaces/frosted-surface (FrostedLabel).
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

export type GlassLabelProps = ComponentPropsWithoutRef<'span'> & { size?: 'sm' | 'lg' }

export function GlassLabel({ className, size = 'sm', ...props }: GlassLabelProps) {
  return (
    <span
      {...props}
      data-wm-ui=""
      ref={watchGlass}
      data-size={size}
      className={[glass.surface, styles.label, className].filter(Boolean).join(' ')}
    />
  )
}
