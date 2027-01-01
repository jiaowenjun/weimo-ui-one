import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Menu, X } from 'lucide-react'
import { Button } from './button'
import { Sidebar } from './sidebar'
import { GlassLabel } from './glass-label'
import { renderSiteBar, useSite, type SiteProps } from './_internal/site'
import './_internal/theme.css'
import styles from './site-shell.module.css'

/* Adapted from weimo-ui-template 0.4.9 · site-template.
MIT License

Copyright (c) 2026 jiaowenjun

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
export type { ThemeMode } from './_internal/site'
export type SiteNavigationItem = { id: string; label: string; href: string }
export type SiteNavigationGroup = { id?: string; title: string; items: readonly SiteNavigationItem[] }
export type SiteShellProps = SiteProps & {
  activeItemId?: string
  navigationGroups?: readonly SiteNavigationGroup[]
  onNavigate?: (item: SiteNavigationItem) => void
  scrollOnNavigate?: boolean
  sidebar?: ReactNode | ((api: { close: () => void }) => ReactNode)
  sidebarHeader?: ReactNode
  sidebarAriaLabel?: string
  showSidebarCloseButton?: boolean
  topBarIslandYield?: boolean
}

// Measure this bar only. A notification may mount after the first paint, or be
// replaced without resizing the viewport. Keep hidden slots in layout for measurements.
function useOverlap(enabled: boolean) {
  const bar = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const root = bar.current
    if (!enabled || !root) return
    const selector = '[data-site-slot]:not([data-site-slot="center"]) > *'
    const measure = () => {
      const center = root.querySelector('[data-site-slot="center"]')
      const box = center?.firstElementChild?.getBoundingClientRect()
      const visible = center?.querySelector('[data-visible="true"]')
      root.querySelectorAll(selector).forEach((el) => {
        const cell = el.getBoundingClientRect()
        el.toggleAttribute(
          'data-site-yield',
          Boolean(
            visible &&
            box &&
            box.width &&
            cell.width &&
            cell.left < box.right + 8 &&
            cell.right > box.left - 8,
          ),
        )
      })
    }
    const sizes = new ResizeObserver(measure)
    const observe = () => {
      sizes.disconnect()
      sizes.observe(root)
      root.querySelectorAll('[data-site-slot] > *').forEach((el) => sizes.observe(el))
      measure()
    }
    const changes = new MutationObserver(observe)
    changes.observe(root, { subtree: true, childList: true, attributeFilter: ['data-visible'] })
    observe()
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('resize', measure)
      changes.disconnect()
      sizes.disconnect()
      root.querySelectorAll('[data-site-yield]').forEach((el) => el.removeAttribute('data-site-yield'))
    }
  }, [enabled])
  return bar
}

export function SiteShell(props: SiteShellProps) {
  const {
    activeItemId,
    navigationGroups,
    onNavigate,
    sidebar,
    sidebarHeader,
    siteName,
    pageTitle,
    topBarLeading,
    topBarIslandYield = false,
  } = props
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const close = useCallback(() => setOpen(false), [])
  const api = useMemo(() => ({ close }), [close])
  const site = useSite(props)
  const bar = useOverlap(topBarIslandYield)
  const custom = typeof sidebar === 'function' ? sidebar(api) : sidebar
  return (
    <div
      {...site.root}
      className={[site.root.className, styles.shell].join(' ')}
      data-overlap={topBarIslandYield || undefined}
    >
      <Sidebar
        ariaLabel={props.sidebarAriaLabel ?? '侧边栏'}
        open={open}
        onClose={close}
        returnFocusRef={opener}
        drawerAction={
          props.showSidebarCloseButton !== false && (
            <Button shape="icon" variant="glass" aria-label="关闭侧边栏" onClick={close}>
              <X />
            </Button>
          )
        }
      >
        {custom ?? (
          <div className={styles.navigation}>
            <div className={styles.identity}>{sidebarHeader ?? <strong>{siteName}</strong>}</div>
            {navigationGroups?.map((group) => (
              <nav aria-label={group.title} key={group.id ?? group.title}>
                <p>{group.title}</p>
                {group.items.map((item) => (
                  <a
                    key={item.id}
                    href={item.href}
                    aria-current={activeItemId === item.id ? 'page' : undefined}
                    onClick={(event) => {
                      if (
                        !onNavigate ||
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey
                      )
                        return
                      event.preventDefault()
                      onNavigate(item)
                      close()
                      if (props.scrollOnNavigate !== false)
                        window.scrollTo({
                          top: 0,
                          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                            ? 'instant'
                            : 'smooth',
                        })
                    }}
                  >
                    <span>{item.label}</span>
                  </a>
                ))}
              </nav>
            ))}
          </div>
        )}
      </Sidebar>
      {renderSiteBar({
        barRef: bar,
        leading: (
          <>
            <Button
              ref={opener}
              shape="icon"
              variant="glass"
              className={styles.trigger}
              aria-label="打开侧边栏"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              tooltip="打开侧边栏"
            >
              <Menu />
            </Button>
            {topBarLeading != null ? (
              <div className={styles.leading}>{topBarLeading}</div>
            ) : (
              pageTitle && (
                <GlassLabel key={pageTitle} className={styles.title} size="lg">
                  <span>{pageTitle}</span>
                </GlassLabel>
              )
            )}
          </>
        ),
        actions: (
          <>
            {props.topBarActions}
            {props.showThemeToggle !== false && <Button {...site.toggle} />}
          </>
        ),
        center: props.topBarCenter,
      })}
      <main className={props.mainClassName}>
        <div {...site.content}>{props.children}</div>
      </main>
    </div>
  )
}
