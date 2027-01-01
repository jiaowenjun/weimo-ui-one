import { useId, useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import './_internal/theme.css'
import styles from './card.module.css'

/* Adapted from weimo-ui-core 0.4.0 · composites/card (BaseCard) and surfaces/card-surface.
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

export type CardProps = Omit<ComponentPropsWithRef<'div'>, 'title'> & {
  title?: ReactNode
  meta?: ReactNode
  metaCollapsible?: boolean
  actionSlot?: ReactNode
  footerSlot?: ReactNode
  metaExpanded?: boolean
  defaultMetaExpanded?: boolean
  onMetaExpandedChange?: (expanded: boolean) => void
}

function present(value: ReactNode) {
  return value != null && typeof value !== 'boolean' && value !== ''
}

export function Card({
  title,
  meta,
  metaCollapsible = false,
  actionSlot,
  footerSlot,
  metaExpanded,
  defaultMetaExpanded = false,
  onMetaExpandedChange,
  children,
  className,
  ...props
}: CardProps) {
  const id = useId()
  const [opened, setOpened] = useState(defaultMetaExpanded)
  const toggle = present(meta) && metaCollapsible
  const expanded = !toggle || (metaExpanded ?? opened)
  return (
    <div {...props} data-wm-ui="" className={[styles.card, className].filter(Boolean).join(' ')}>
      {(present(title) || toggle || present(actionSlot)) && (
        <header className={styles.header}>
          {present(title) && <span className={styles.title}>{title}</span>}
          {toggle && (
            <button
              type="button"
              className={styles.toggle}
              aria-expanded={expanded}
              aria-controls={id}
              aria-label={expanded ? '收起元信息' : '展开元信息'}
              onClick={() => {
                if (metaExpanded === undefined) setOpened(!expanded)
                onMetaExpandedChange?.(!expanded)
              }}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          )}
          {present(actionSlot) && <div>{actionSlot}</div>}
        </header>
      )}
      {present(meta) && (
        <div id={id} className={styles.region} inert={!expanded} data-expanded={expanded}>
          <div className={styles.meta}>{meta}</div>
        </div>
      )}
      {present(children) && <div className={styles.body}>{children}</div>}
      {present(footerSlot) && <div className={styles.footer}>{footerSlot}</div>}
    </div>
  )
}
