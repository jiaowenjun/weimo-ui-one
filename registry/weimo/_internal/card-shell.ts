// Adapted from weimo-ui-editor 0.4.3. MIT notice in document-card.tsx.
export const MORPH_DURATION = 320
export const MOBILE_MORPH_DURATION = 320
export const MORPH_PAD = 24
export const KEYBOARD_CLOSE_WAIT = 180
export const MOBILE_VIEWPORT_QUERY = '(max-width: 640px)'
export const DIALOG_MARGIN = 12

type PopoverElement = HTMLElement & {
  hidePopover?: () => void
  showPopover?: () => void
}

export type ShellRect = {
  height: number
  left: number
  top: number
  width: number
}

export type CardPhase = 'view' | 'prepare' | 'opening' | 'edit' | 'closing'

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function getMorphDuration() {
  if (prefersReducedMotion()) return 0

  return window.matchMedia(MOBILE_VIEWPORT_QUERY).matches ? MOBILE_MORPH_DURATION : MORPH_DURATION
}

export function getDialogRect(options?: { maxHeight?: number; maxWidth?: number }): ShellRect {
  const viewport = window.visualViewport
  const viewportWidth = viewport?.width ?? window.innerWidth
  const viewportHeight = viewport?.height ?? window.innerHeight
  const offsetLeft = viewport?.offsetLeft ?? 0
  const offsetTop = viewport?.offsetTop ?? 0
  const maxWidth = options?.maxWidth ?? 720
  const maxHeight = options?.maxHeight ?? 620
  const width = Math.min(maxWidth, Math.max(280, viewportWidth - DIALOG_MARGIN * 2))
  const height = Math.min(maxHeight, Math.max(240, viewportHeight - DIALOG_MARGIN * 2))
  const isMobile = window.matchMedia(MOBILE_VIEWPORT_QUERY).matches

  return {
    left: offsetLeft + (viewportWidth - width) / 2,
    top: isMobile ? offsetTop + DIALOG_MARGIN : offsetTop + (viewportHeight - height) / 2,
    width,
    height,
  }
}

export function applyRect(element: HTMLElement, rect: ShellRect) {
  element.style.top = `${rect.top}px`
  element.style.left = `${rect.left}px`
  element.style.width = `${rect.width}px`
  element.style.height = `${rect.height}px`
}

export function showInTopLayer(element: HTMLElement | null) {
  if (!element) return false

  const popover = element as PopoverElement
  if (typeof popover.showPopover !== 'function') return false

  try {
    if (!element.hasAttribute('popover')) {
      element.setAttribute('popover', 'manual')
    }
    if (!element.matches(':popover-open')) {
      popover.showPopover()
    }
    return element.matches(':popover-open')
  } catch {
    return false
  }
}

export function hideFromTopLayer(element: HTMLElement | null) {
  if (!element) return

  const popover = element as PopoverElement
  try {
    if (typeof popover.hidePopover === 'function' && element.matches(':popover-open')) {
      popover.hidePopover()
    }
  } catch {
    // The popover may already be detached during unmount.
  }
}

export function clearShellGeometry(shell: HTMLElement, animatingClass: string) {
  shell.classList.remove(animatingClass)
  shell.style.position = ''
  shell.style.zIndex = ''
  shell.style.margin = ''
  shell.style.right = ''
  shell.style.bottom = ''
  shell.style.top = ''
  shell.style.left = ''
  shell.style.width = ''
  shell.style.height = ''
}

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',')

export function getFocusableElements(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => element.getClientRects().length > 0 && !element.closest('[inert]'),
  )
}

export function inertSiblingsOf(anchor: HTMLElement, skip?: HTMLElement | null) {
  const inerted: HTMLElement[] = []
  let node: HTMLElement | null = anchor

  while (node && node !== document.body) {
    const parentElement: HTMLElement | null = node.parentElement
    if (!parentElement) break

    for (const sibling of Array.from(parentElement.children)) {
      if (sibling === node || sibling === skip) continue
      if (sibling instanceof HTMLElement && !sibling.hasAttribute('inert')) {
        sibling.setAttribute('inert', '')
        inerted.push(sibling)
      }
    }

    node = parentElement
  }

  return inerted
}

export function stageVisibilityHandoff(shell: HTMLElement, slot: HTMLElement) {
  const ghost = shell.cloneNode(true) as HTMLElement
  ghost.setAttribute('aria-hidden', 'true')
  ghost.removeAttribute('id')
  ghost.querySelectorAll('[id]').forEach((node) => {
    node.removeAttribute('id')
  })
  ghost.style.position = 'absolute'
  ghost.style.inset = '0'
  ghost.style.pointerEvents = 'none'
  slot.appendChild(ghost)
  shell.style.visibility = 'hidden'

  let restored = false
  const restore = () => {
    if (restored) return
    restored = true
    shell.style.visibility = ''
    ghost.remove()
  }

  return restore
}
