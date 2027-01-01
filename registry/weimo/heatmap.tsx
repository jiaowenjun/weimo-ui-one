import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react'
import { localDate, weeks, type HeatmapCell, type HeatmapDailyCount } from './_internal/heatmap'
import './_internal/theme.css'
import styles from './heatmap.module.css'

/* Adapted from weimo-ui-stats 0.2.1 · heatmap.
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
export type { HeatmapCell, HeatmapDailyCount } from './_internal/heatmap'
export type HeatmapProps = Omit<
  ComponentPropsWithoutRef<'div'>,
  'onSelect' | 'aria-label' | 'children'
> & {
  dailyCounts?: readonly HeatmapDailyCount[]
  activeDate?: string
  ariaLabel?: string
  onDateSelect?: (date: string, cell: HeatmapCell) => void
}

function useToday() {
  const [today, set] = useState(() => localDate(new Date()))
  useEffect(() => {
    let timer: number
    const sync = () => {
      clearTimeout(timer)
      const now = new Date()
      set(localDate(now))
      const midnight = new Date(now)
      midnight.setHours(24, 0, 0, 0)
      timer = window.setTimeout(sync, midnight.getTime() - now.getTime())
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  return today
}

// One popover for the whole grid. The accessible label remains on each button.
function useHint() {
  const tip = useRef<HTMLSpanElement>(null)
  const timer = useRef<number>(undefined)
  function close() {
    clearTimeout(timer.current)
    if (tip.current?.matches(':popover-open')) tip.current.hidePopover()
  }
  function show(button: HTMLButtonElement, delay: number) {
    const el = tip.current
    if (!el?.showPopover) return
    const instant = el.matches(':popover-open')
    close()
    const open = () => {
      if (!button.isConnected || !el.isConnected) return
      el.textContent = button.dataset.count === '0' ? button.dataset.date! : button.ariaLabel
      el.showPopover()
      const box = button.getBoundingClientRect()
      const above = box.top > el.offsetHeight + 10
      const left = box.left + (box.width - el.offsetWidth) / 2
      el.style.left = Math.round(Math.max(5, Math.min(left, innerWidth - el.offsetWidth - 5))) + 'px'
      el.style.top = Math.round(above ? box.top - el.offsetHeight - 6 : box.bottom + 6) + 'px'
      el.style.transformOrigin = above ? 'center bottom' : 'center top'
    }
    if (instant || delay === 0) open()
    else timer.current = window.setTimeout(open, delay)
  }
  useEffect(() => {
    const dismiss = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', dismiss)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      close()
      window.removeEventListener('keydown', dismiss)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [])
  return { tip, show, close }
}

export function Heatmap({
  activeDate = '',
  ariaLabel = '日期热力图',
  dailyCounts = [],
  className,
  onDateSelect,
  role = 'group',
  ...props
}: HeatmapProps) {
  const today = useToday()
  const hint = useHint()
  return (
    <div
      {...props}
      role={role}
      aria-label={ariaLabel}
      data-wm-ui=""
      className={[styles.root, className].filter(Boolean).join(' ')}
    >
      <div className={styles.grid}>
        {weeks(dailyCounts, today, activeDate).map(({ month, cells }) => (
          <div key={cells[0]!.date} className={styles.column}>
            {cells.map((cell) => (
              <button
                key={cell.date}
                className={styles.cell}
                aria-label={cell.date + '，' + cell.count + ' 条记录'}
                aria-pressed={cell.isActive}
                aria-current={cell.isToday ? 'date' : undefined}
                type="button"
                data-date={cell.date}
                data-count={cell.count}
                data-level={cell.level}
                onClick={() => {
                  hint.close()
                  onDateSelect?.(cell.date, cell)
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') hint.show(e.currentTarget, 180)
                }}
                onPointerLeave={hint.close}
                onFocus={(e) => {
                  if (e.currentTarget.matches(':focus-visible')) hint.show(e.currentTarget, 0)
                }}
                onBlur={hint.close}
              />
            ))}
            <span className={styles.month} aria-hidden={!month}>
              {month}
            </span>
          </div>
        ))}
      </div>
      <span role="tooltip" popover="manual" className={styles.tip} ref={hint.tip} />
    </div>
  )
}
