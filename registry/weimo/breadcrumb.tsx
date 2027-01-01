import { useLayoutEffect, useRef, type ReactNode } from 'react'
import * as Menu from '@radix-ui/react-dropdown-menu'
import './_internal/theme.css'
import styles from './breadcrumb.module.css'

/* Adapted from weimo-ui-tagtree 0.5.3, tag-bread.tsx.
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

type Level = { tag: string; label: string }

export type TagBreadcrumbProps = (
  | { tag: string; items?: never }
  | { items: readonly Level[]; tag?: never }
) & {
  label?: string
  onSelect?: (tag: string) => void
  maxVisible?: number
  prefix?: ReactNode
  separator?: ReactNode
  portalContainer?: HTMLElement | null
}

function prefixes(tag: string) {
  const parts = tag
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean)
  return parts.map((label, i) => ({ label, tag: parts.slice(0, i + 1).join('/') }))
}

export function TagBreadcrumb({
  tag,
  items,
  label = '标签路径',
  onSelect,
  maxVisible = 4,
  prefix = '#',
  separator = '/',
  portalContainer,
}: TagBreadcrumbProps) {
  const root = useRef<HTMLElement>(null)
  const width = useRef(0)
  useLayoutEffect(() => {
    const nav = root.current
    const from = width.current
    const to = nav?.offsetWidth ?? 0
    width.current = to
    if (!nav || !from || from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // Animate the frame only. Text, focus and the current path change immediately.
    const motion = nav.animate(
      { width: [from + 'px', to + 'px'] },
      { duration: 180, easing: 'cubic-bezier(.2, 0, 0, 1)' },
    )
    return () => {
      if (motion.playState === 'running') width.current = nav.offsetWidth
      motion.cancel()
    }
  }, [tag, items, maxVisible, prefix, separator])

  const path = items ?? prefixes(tag)
  if (!path.length) return null
  const limit = Math.max(2, Math.floor(maxVisible))
  const hidden = path.length > limit ? path.slice(1, path.length - limit + 1) : []
  const shown = hidden.length ? [path[0]!, ...path.slice(1 - limit)] : path

  function back(value: string) {
    onSelect?.(value)
    // A shorter path can remove the focused link or the ellipsis trigger.
    requestAnimationFrame(() => {
      const nav = root.current
      if (nav && nav.ownerDocument.activeElement === nav.ownerDocument.body) nav.focus()
    })
  }

  return (
    <nav ref={root} tabIndex={-1} className={styles.path} aria-label={label} data-wm-ui="">
      {prefix != null && (
        <span aria-hidden="true" className={styles.prefix}>
          {prefix}
        </span>
      )}
      <ol>
        {shown.map((item, i) => (
          <li key={item.tag}>
            {i > 0 && (
              <span aria-hidden="true" className={styles.divider}>
                {separator}
              </span>
            )}
            {i === 1 && hidden.length > 0 && (
              <>
                <Menu.Root modal={false}>
                  <Menu.Trigger
                    type="button"
                    className={styles.more}
                    disabled={portalContainer === null}
                    aria-label="展开省略的面包屑层级"
                  >
                    ⋯
                  </Menu.Trigger>
                  {portalContainer !== null && (
                    <Menu.Portal container={portalContainer}>
                      <Menu.Content
                        data-wm-ui=""
                        className={styles.levels}
                        sideOffset={6}
                        collisionPadding={8}
                        onEscapeKeyDown={(event) => event.stopPropagation()}
                        align="start"
                      >
                        {hidden.map((level) => (
                          <Menu.Item
                            key={level.tag}
                            disabled={!onSelect}
                            onSelect={() => back(level.tag)}
                          >
                            {level.label}
                          </Menu.Item>
                        ))}
                      </Menu.Content>
                    </Menu.Portal>
                  )}
                </Menu.Root>
                <span aria-hidden="true" className={styles.divider}>
                  {separator}
                </span>
              </>
            )}
            {i === shown.length - 1 ? (
              <span aria-current="page" title={item.label}>
                {item.label}
              </span>
            ) : onSelect ? (
              <button type="button" title={item.label} onClick={() => back(item.tag)}>
                {item.label}
              </button>
            ) : (
              <span title={item.label}>{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
