import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react'
import './_internal/theme.css'
import styles from './toolbar.module.css'

/* Adapted from weimo-ui-core 0.4.0 · layout/bars/float-bar.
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
export type ToolbarProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'role'> & {
  'aria-label': string
  leftSlot?: ReactNode
  centerSlot?: ReactNode
  rightSlot?: ReactNode
  frameClassName?: string
  leftSlotClassName?: string
  centerSlotClassName?: string
  rightSlotClassName?: string
}

function join(...classes: (string | undefined)[]) {
  return classes.filter(Boolean).join(' ')
}

// Slots can contain a whole group of application buttons. Keep their native
// activation, form behavior and refs, and leave nested toolbars in charge of themselves.
function manageFocus(root: HTMLDivElement, frame: HTMLDivElement) {
  const doc = root.ownerDocument
  const original = new Map<HTMLElement, string | null>()
  let current: HTMLElement | undefined
  let items: HTMLElement[] = []
  let inside = false
  function restore(el: HTMLElement) {
    const value = original.get(el)
    if (value == null) el.removeAttribute('tabindex')
    else el.setAttribute('tabindex', value)
    original.delete(el)
  }
  function select(target: HTMLElement | undefined) {
    current = target
    for (const el of original.keys()) {
      const index = el === current ? 0 : -1
      if (el.getAttribute('tabindex') !== String(index)) el.tabIndex = index
    }
  }
  function refresh() {
    const controls = Array.from(root.querySelectorAll<HTMLElement>('button,a[href]')).filter(
      (el) => el.closest('[role="toolbar"]') === root,
    )
    for (const el of original.keys()) if (!controls.includes(el)) restore(el)
    for (const el of controls) if (!original.has(el)) original.set(el, el.getAttribute('tabindex'))
    const previous = current
    const index = previous ? items.indexOf(previous) : 0
    items = controls.filter(
      (el) =>
        !el.matches(':disabled,[aria-disabled="true"]') &&
        !el.closest('[hidden],[inert],[aria-hidden="true"]') &&
        el.getClientRects().length > 0 &&
        getComputedStyle(el).visibility === 'visible',
    )
    if (previous && items.includes(previous)) select(previous)
    else {
      select(items[Math.min(index, items.length - 1)])
      if (inside && previous && (doc.activeElement === doc.body || doc.activeElement === previous))
        current?.focus()
      if (!current) inside = false
    }
    root.toggleAttribute('data-overflow', frame.offsetWidth > root.clientWidth)
  }
  function reveal(el: HTMLElement) {
    if (!root.hasAttribute('data-overflow')) return
    const box = el.getBoundingClientRect(),
      view = root.getBoundingClientRect()
    if (box.left < view.left + 6) root.scrollLeft += box.left - view.left - 6
    else if (box.right > view.right - 6) root.scrollLeft += box.right - view.right + 6
  }
  // A final compositor scroll after a swipe can undo the keyboard focus adjustment.
  // Check it once at scrollend, unless the user has started a new gesture.
  let keyboardTarget: HTMLElement | undefined
  function cancelReveal() {
    keyboardTarget = undefined
  }
  function settle() {
    const target = keyboardTarget
    cancelReveal()
    if (target && doc.activeElement === target) reveal(target)
  }
  function onFocus(event: FocusEvent) {
    const el = event.target
    if (el instanceof HTMLElement && items.includes(el)) {
      inside = true
      select(el)
      reveal(el)
    } else inside = false
  }
  function onBlur(event: FocusEvent) {
    cancelReveal()
    if (event.relatedTarget) inside = false
    else {
      // Chromium fires focusout before detaching a focused button. Wait until
      // the DOM update finishes to distinguish removal from an ordinary blur.
      const previous = current
      queueMicrotask(() => {
        if (
          previous === current &&
          previous?.isConnected &&
          !previous.matches(':disabled') &&
          doc.activeElement !== previous
        )
          inside = false
      })
    }
  }
  function onKey(event: KeyboardEvent) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return
    const index = items.findIndex((item) => item === event.target)
    if (index < 0) return
    const next = getComputedStyle(root).direction === 'rtl' ? -1 : 1
    let target: number
    switch (event.key) {
      case 'Home':
        target = 0
        break
      case 'End':
        target = items.length - 1
        break
      case 'ArrowLeft':
        target = index - next
        break
      case 'ArrowRight':
        target = index + next
        break
      default:
        return
    }
    event.preventDefault()
    const item = items[(target + items.length) % items.length]
    if (!item) return
    if (doc.activeElement === item) reveal(item)
    else item.focus({ preventScroll: true })
    if (root.hasAttribute('data-overflow')) keyboardTarget = item
  }
  const resize = new ResizeObserver(refresh)
  resize.observe(frame)
  resize.observe(root)
  const changes = new MutationObserver(refresh)
  changes.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: [
      'disabled',
      'aria-disabled',
      'hidden',
      'aria-hidden',
      'inert',
      'href',
      'class',
      'style',
    ],
  })
  root.addEventListener('pointerdown', cancelReveal)
  root.addEventListener('wheel', cancelReveal, { passive: true })
  root.addEventListener('scrollend', settle)
  root.addEventListener('keydown', onKey)
  root.addEventListener('focusin', onFocus)
  root.addEventListener('focusout', onBlur)
  refresh()
  return () => {
    changes.disconnect()
    resize.disconnect()
    root.removeEventListener('pointerdown', cancelReveal)
    root.removeEventListener('wheel', cancelReveal)
    root.removeEventListener('scrollend', settle)
    root.removeEventListener('keydown', onKey)
    root.removeEventListener('focusin', onFocus)
    root.removeEventListener('focusout', onBlur)
    for (const el of original.keys()) restore(el)
  }
}

export function Toolbar({
  ref,
  className,
  frameClassName,
  leftSlot,
  centerSlot,
  rightSlot,
  leftSlotClassName,
  centerSlotClassName,
  rightSlotClassName,
  ...props
}: ToolbarProps) {
  const root = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  useImperativeHandle(ref, () => root.current!, [])
  useLayoutEffect(() => manageFocus(root.current!, frame.current!), [])
  return (
    <div {...props} ref={root} role="toolbar" data-wm-ui="" className={join(styles.root, className)}>
      <div ref={frame} className={join(styles.frame, frameClassName)}>
        <div className={join(styles.slot, leftSlotClassName)}>{leftSlot}</div>
        <div className={join(styles.slot, styles.center, centerSlotClassName)}>{centerSlot}</div>
        <div className={join(styles.slot, styles.right, rightSlotClassName)}>{rightSlot}</div>
      </div>
    </div>
  )
}
