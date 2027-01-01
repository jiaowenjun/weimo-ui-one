import { useState, useRef, useLayoutEffect, type ComponentPropsWithRef } from 'react'
import './_internal/theme.css'
import styles from './animated-number.module.css'

/* Adapted from weimo-ui-core 0.4.0 · display/magic-number (MagicNumber).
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

export type AnimatedNumberProps = Omit<ComponentPropsWithRef<'span'>, 'children'> & {
  value: number
  duration?: number
  easing?: (progress: number) => number
  format?: (value: number) => string
  animateOnMount?: boolean
}

const easeOut = (fraction: number) => 1 - (1 - fraction) ** 3
const integer = (value: number) => String(Math.round(value))

export function AnimatedNumber({
  value,
  duration = 1000,
  easing = easeOut,
  format = integer,
  animateOnMount = false,
  className,
  ...props
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(animateOnMount ? 0 : value)
  const current = useRef(display)
  const options = useRef({ duration, easing })
  useLayoutEffect(() => {
    options.current = { duration, easing }
  }, [duration, easing])

  // Sample options once per target. A parent may pass fresh functions on every render.
  useLayoutEffect(() => {
    const from = current.current
    if (Object.is(from, value)) return
    const { duration, easing } = options.current
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function finish() {
      cancelAnimationFrame(frame)
      reduced.removeEventListener('change', finish)
      current.current = value
      setDisplay(value)
    }
    if (
      reduced.matches ||
      !Number.isFinite(from) ||
      !Number.isFinite(value) ||
      !Number.isFinite(duration) ||
      duration <= 0
    ) {
      finish()
      return
    }
    const start = performance.now()
    function tick(now: number) {
      const progress = Math.max(0, (now - start) / duration)
      if (progress >= 1) return finish()
      const fraction = easing(progress)
      current.current = from + (value - from) * fraction
      setDisplay(current.current)
      frame = requestAnimationFrame(tick)
    }
    reduced.addEventListener('change', finish)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      reduced.removeEventListener('change', finish)
    }
  }, [value])
  return (
    <span {...props} data-wm-ui="" className={[styles.number, className].filter(Boolean).join(' ')}>
      {format(display)}
    </span>
  )
}
