import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import './_internal/theme.css'
import styles from './sidebar.module.css'

/* Adapted from weimo-ui-core 0.4.0 · layout/sidebar (SideBar).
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

export type SidebarProps = Omit<ComponentPropsWithoutRef<'aside'>, 'aria-label' | 'onClose'> & {
  ariaLabel?: string
  /** Narrow screens only. The application decides whether to accept each close request. */
  open?: boolean
  onClose: () => void
  showCloseButton?: boolean
  closeButtonLabel?: string
  drawerAction?: ReactNode
  /** Use a drawer at every width, e.g. for an auxiliary panel. */
  drawerOnly?: boolean
  /** A stable target if the original trigger disappears or tapping it did not move focus. */
  returnFocusRef?: RefObject<HTMLElement | null>
  /** Mount nested portals here, inside the top layer but outside the scrolling panel. */
  portalRef?: Ref<HTMLDivElement>
}

const desktop = '(min-width: 700px)'
function subscribe(update: () => void) {
  const media = window.matchMedia(desktop)
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}

function observeSwipe(dialog: HTMLDialogElement, dismiss: () => void) {
  const controller = new AbortController()
  const { signal } = controller
  let start: PointerEvent | undefined
  let dragging = false
  let outside: PointerEvent | undefined
  function onBackdrop(event: PointerEvent) {
    if (event.target !== dialog) return false
    const box = dialog.getBoundingClientRect()
    return (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    )
  }
  function release() {
    start = undefined
    outside = undefined
    dragging = false
    delete dialog.dataset.dragging
    dialog.style.removeProperty('--wm-sidebar-drag')
  }
  dialog.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary) return release()
      // WebKit may retarget a synthetic click on the narrow backdrop to nearby content.
      if (event.button === 0 && onBackdrop(event)) {
        outside = event
        return
      }
      const target = event.target
      if (
        event.button !== 0 ||
        !(target instanceof Element) ||
        !target.closest('[data-sidebar-variant="drawer"]') ||
        target.closest(
          'input, textarea, select, [contenteditable], [role="slider"], [data-wm-no-swipe]',
        ) ||
        dialog.ownerDocument.getSelection()?.isCollapsed === false
      )
        return
      start = event
    },
    { signal },
  )
  dialog.addEventListener(
    'pointermove',
    (event) => {
      if (!start || start.pointerId !== event.pointerId) return
      const distance = start.clientX - event.clientX
      if (!dragging) {
        const vertical = Math.abs(event.clientY - start.clientY)
        if (Math.max(Math.abs(distance), vertical) < 10) return
        if (distance <= vertical) return release()
        dragging = true
        dialog.setPointerCapture(event.pointerId)
        dialog.dataset.dragging = ''
      }
      dialog.style.setProperty(
        '--wm-sidebar-drag',
        -Math.min(dialog.offsetWidth, Math.max(0, distance)) + 'px',
      )
    },
    { signal },
  )
  dialog.addEventListener(
    'touchmove',
    (event) => {
      // Claim only a committed left swipe. A native fling can swallow the next tap
      // even after the dialog has closed and focus has returned to the trigger.
      if (dragging && start?.pointerType === 'touch' && event.touches.length === 1 && event.cancelable)
        event.preventDefault()
    },
    { signal, capture: true, passive: false },
  )
  dialog.addEventListener(
    'pointerup',
    (event) => {
      if (outside?.pointerId === event.pointerId) {
        const tap =
          onBackdrop(event) &&
          Math.hypot(event.clientX - outside.clientX, event.clientY - outside.clientY) < 10
        release()
        if (tap) dismiss()
        return
      }
      if (!start || start.pointerId !== event.pointerId) return
      const distance = start.clientX - event.clientX
      const duration = Math.max(event.timeStamp - start.timeStamp, 1)
      const close =
        dragging && distance >= 10 && (distance > dialog.offsetWidth / 2 || distance / duration >= 0.5)
      release()
      if (close) dismiss()
    },
    { signal },
  )
  dialog.addEventListener('pointercancel', release, { signal })
  dialog.addEventListener(
    'lostpointercapture',
    (event) => {
      // Implicit touch capture on the child ends when the drawer takes over.
      if (event.target === dialog) release()
    },
    { signal },
  )
  return () => {
    controller.abort()
    release()
  }
}

function restoreScroll(container: HTMLElement, offset: number) {
  if (container.firstElementChild) container.firstElementChild.scrollTop = offset
}

export function Sidebar({
  open = false,
  onClose,
  ariaLabel = '侧边栏',
  drawerOnly = false,
  returnFocusRef,
  portalRef,
  showCloseButton = false,
  closeButtonLabel = '关闭侧边栏',
  drawerAction,
  className,
  children,
  role,
  onScroll,
  ...props
}: SidebarProps) {
  const wide =
    useSyncExternalStore(
      subscribe,
      () => window.matchMedia(desktop).matches,
      () => false,
    ) && !drawerOnly
  const frame = useRef<HTMLDivElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const [host, setHost] = useState<HTMLDivElement>()
  const closeButton = useRef<HTMLButtonElement>(null)
  const offset = useRef(0)
  const close = useRef(onClose)
  const previous = useRef<HTMLElement | null>(null)
  const closingOnResize = useRef(false)
  useLayoutEffect(() => {
    close.current = onClose
  }, [onClose])

  // Keep a single React tree, including uncontrolled inputs and the panel's scroll position.
  useLayoutEffect(() => {
    const target = wide ? frame.current! : modal.current!
    if (!host) {
      const container = target.ownerDocument.createElement('div')
      container.className = styles.mount!
      target.prepend(container)
      setHost(container)
      return
    }
    if (host.parentNode !== target) target.prepend(host)
    restoreScroll(host, offset.current)
  }, [wide, host])

  useLayoutEffect(() => {
    if (wide) previous.current = null
    if (wide && open && !closingOnResize.current) close.current()
    closingOnResize.current = wide && open
  }, [wide, open])
  useLayoutEffect(() => {
    const dialog = modal.current

    if (!dialog || !host) return
    if (open) {
      delete dialog.dataset.closing
      if (!dialog.open) {
        const active = dialog.ownerDocument.activeElement
        previous.current =
          active instanceof HTMLElement && active !== dialog.ownerDocument.body ? active : null
        if (offset.current > 0) dialog.setAttribute('autofocus', '')
        dialog.showModal()
        dialog.removeAttribute('autofocus')
        if (offset.current === 0) closeButton.current?.focus({ preventScroll: true })
        restoreScroll(host, offset.current)
      }
      return observeSwipe(dialog, () => close.current())
    }
    if (!dialog.open) return
    offset.current = host.firstElementChild?.scrollTop ?? 0
    dialog.dataset.closing = ''
    let cancelled = false
    function finish() {
      if (cancelled || !dialog?.open) return
      dialog.close()
      delete dialog.dataset.closing
      const original = previous.current
      const target = original?.isConnected ? original : returnFocusRef?.current
      target?.focus({ preventScroll: true })
      previous.current = null
    }
    const animations = dialog.getAnimations()
    if (animations.length) void Promise.allSettled(animations.map((a) => a.finished)).then(finish)
    else finish()
    return () => {
      cancelled = true
    }
  }, [wide, open, host, returnFocusRef])

  return (
    <>
      {wide ? (
        <div ref={frame} className={styles.frame}>
          <div ref={portalRef} />
        </div>
      ) : (
        <dialog
          ref={modal}
          className={styles.drawer}
          aria-label={ariaLabel}
          onCancel={(event) => {
            event.preventDefault()
            if (open) onClose()
          }}
        >
          <div ref={portalRef} />
        </dialog>
      )}
      {host &&
        createPortal(
          <aside
            {...props}
            onScroll={(event) => {
              if (event.currentTarget.clientHeight) offset.current = event.currentTarget.scrollTop
              onScroll?.(event)
            }}
            role={wide ? (role ?? 'complementary') : 'presentation'}
            aria-label={wide ? ariaLabel : undefined}
            data-wm-ui=""
            data-sidebar-variant={wide ? 'normal' : 'drawer'}
            className={[styles.panel, className].filter(Boolean).join(' ')}
          >
            {!wide && (drawerAction || showCloseButton) ? (
              <div className={styles.action}>
                {drawerAction || (
                  <button
                    type="button"
                    ref={closeButton}
                    className={styles.close}
                    aria-label={closeButtonLabel}
                    onClick={onClose}
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                )}
              </div>
            ) : null}
            {children}
          </aside>,
          host,
        )}
    </>
  )
}
