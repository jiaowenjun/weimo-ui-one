// Adapted from weimo-ui-editor 0.4.3. MIT notice in document-card.tsx.
import styles from './document-card.module.css'
import { useCallback, useMemo, type RefObject } from 'react'

import { applyRect, getDialogRect, getMorphDuration, MORPH_PAD, type ShellRect } from './card-shell'

import type { CardPhase } from './card-shell'

export type CardMorph = {
  captureFoldedRect: () => ShellRect | null
  fixShellAtFolded: (rect: ShellRect) => void
  flyToDialog: (session: number, onArrive: () => void) => void
  flyToFolded: (session: number, onArrive: () => void) => void
  measureNextViewHeight: () => number | null
}

export function useCardMorph({
  shellRef,
  slotRef,
  phaseRef,
  isCurrentSession,
}: {
  shellRef: RefObject<HTMLDivElement | null>
  slotRef: RefObject<HTMLDivElement | null>
  phaseRef: RefObject<CardPhase>
  isCurrentSession: (session: number) => boolean
}): CardMorph {
  const animatingClass = styles.animating!

  const measureNextViewHeight = useCallback((): number | null => {
    const shell = shellRef.current
    const slot = slotRef.current
    const render = shell?.querySelector<HTMLElement>('.' + styles.render)
    const header = shell?.querySelector<HTMLElement>('.' + styles.header)
    if (!shell || !slot || !render || !header) return null

    const shellStyle = getComputedStyle(shell)
    const borderWidth =
      parseFloat(shellStyle.borderTopWidth || '0') + parseFloat(shellStyle.borderBottomWidth || '0')

    const contentProbe = render.cloneNode(true) as HTMLElement
    contentProbe.style.position = 'absolute'
    contentProbe.style.visibility = 'hidden'
    contentProbe.style.pointerEvents = 'none'
    contentProbe.style.inset = 'auto'
    contentProbe.style.width = `${slot.clientWidth - borderWidth}px`
    contentProbe.style.maxHeight = 'none'
    contentProbe.style.overflow = 'visible'
    slot.appendChild(contentProbe)
    const contentHeight = contentProbe.scrollHeight
    contentProbe.remove()
    if (!(contentHeight > 0)) return null

    const nextHeight = header.offsetHeight + contentHeight + borderWidth

    return nextHeight > 0 ? nextHeight : null
  }, [shellRef, slotRef])

  const captureFoldedRect = useCallback((): ShellRect | null => {
    const shell = shellRef.current
    const slot = slotRef.current
    if (!shell || !slot) return null

    const first = shell.getBoundingClientRect()
    slot.style.height = `${slot.getBoundingClientRect().height}px`
    return {
      top: first.top,
      left: first.left,
      width: first.width,
      height: first.height,
    }
  }, [shellRef, slotRef])

  const fixShellAtFolded = useCallback(
    (rect: ShellRect) => {
      const shell = shellRef.current
      if (!shell) return

      shell.classList.remove(animatingClass)
      shell.style.position = 'fixed'
      shell.style.zIndex = '101'
      shell.style.margin = '0'
      shell.style.right = 'auto'
      shell.style.bottom = 'auto'
      applyRect(shell, rect)
    },
    [animatingClass, shellRef],
  )

  const flyToDialog = useCallback(
    (session: number, onArrive: () => void) => {
      const shell = shellRef.current
      if (!shell) return

      void shell.getBoundingClientRect()
      const duration = getMorphDuration()
      window.requestAnimationFrame(() => {
        if (!isCurrentSession(session) || phaseRef.current !== 'opening' || !shell.isConnected) {
          return
        }
        if (duration > 0) {
          shell.classList.add(animatingClass)
        }
        applyRect(shell, getDialogRect())
        // Wait only for the shell geometry. A busy compositor can outlive a JS timer.
        const motion = shell
          .getAnimations()
          .filter(
            (animation) =>
              'transitionProperty' in animation &&
              ['top', 'left', 'width', 'height'].includes(String(animation.transitionProperty)),
          )
        const finish = () => {
          if (!isCurrentSession(session) || phaseRef.current !== 'opening' || !shell.isConnected) {
            return
          }
          shell.classList.remove(animatingClass)
          // A viewport resize may have cancelled the original transition.
          applyRect(shell, getDialogRect())
          onArrive()
        }
        if (motion.length === 0) finish()
        else void Promise.allSettled(motion.map((animation) => animation.finished)).then(finish)
      })
    },
    [animatingClass, isCurrentSession, phaseRef, shellRef],
  )

  const flyToFolded = useCallback(
    (session: number, onArrive: () => void) => {
      const shell = shellRef.current
      const slot = slotRef.current
      if (!shell || !slot) return

      const duration = getMorphDuration()
      const target = slot.getBoundingClientRect()

      const nextHeight = measureNextViewHeight()
      if (nextHeight != null) {
        slot.style.height = `${nextHeight}px`
      }

      if (duration > 0) {
        shell.classList.add(animatingClass)
      }
      applyRect(shell, {
        top: target.top,
        left: target.left,
        width: target.width,
        height: nextHeight ?? target.height,
      })

      window.setTimeout(() => {
        if (!isCurrentSession(session) || phaseRef.current !== 'closing' || !shell.isConnected) {
          return
        }
        onArrive()
      }, duration + MORPH_PAD)
    },
    [animatingClass, isCurrentSession, measureNextViewHeight, phaseRef, shellRef, slotRef],
  )

  return useMemo(
    () => ({
      captureFoldedRect,
      fixShellAtFolded,
      flyToDialog,
      flyToFolded,
      measureNextViewHeight,
    }),
    [captureFoldedRect, fixShellAtFolded, flyToDialog, flyToFolded, measureNextViewHeight],
  )
}
