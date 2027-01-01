// Adapted from weimo-ui-editor 0.4.3. MIT notice in document-card.tsx.
import {
  applyRect,
  getDialogRect,
  getMorphDuration,
  MOBILE_VIEWPORT_QUERY,
  MORPH_PAD,
  type CardPhase,
} from './card-shell'

export function watchDialogViewport(
  shell: HTMLElement,
  phase: () => CardPhase,
  isCurrent: () => boolean,
  animatingClass: string,
) {
  const viewport = window.visualViewport
  let resizeTimer: number | null = null
  let disposed = false
  const active = () => !disposed && isCurrent() && (phase() === 'opening' || phase() === 'edit')

  const resize = () => {
    if (!active()) return
    if (phase() === 'opening') {
      applyRect(shell, getDialogRect())
      return
    }

    shell.classList.add(animatingClass)
    applyRect(shell, getDialogRect())

    if (resizeTimer !== null) window.clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(() => {
      resizeTimer = null
      if (active() && phase() === 'edit') shell.classList.remove(animatingClass)
    }, getMorphDuration() + MORPH_PAD)
  }

  const scroll = () => {
    if (!active() || phase() !== 'edit' || !window.matchMedia(MOBILE_VIEWPORT_QUERY).matches) return
    const rect = getDialogRect()

    shell.style.top = `${rect.top}px`
    shell.style.left = `${rect.left}px`
  }

  viewport?.addEventListener('resize', resize)
  viewport?.addEventListener('scroll', scroll)
  window.addEventListener('resize', resize)
  return () => {
    disposed = true
    viewport?.removeEventListener('resize', resize)
    viewport?.removeEventListener('scroll', scroll)
    window.removeEventListener('resize', resize)
    if (resizeTimer !== null) window.clearTimeout(resizeTimer)
  }
}
