// Adapted from weimo-ui-editor 0.4.3. MIT notice in document-card.tsx.
import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react'

import type { RichEditorFocusPosition, RichEditorHandle } from './document-editor'
import { getFocusableElements } from './card-shell'
import { watchDialogViewport } from './dialog-viewport'

import type { CardPhase } from './card-shell'

const AUTO_FOCUS_RETRIES = 3
const AUTO_FOCUS_RETRY_DELAY = 50
const KEYBOARD_OPEN_THRESHOLD = 120

export type ViewportAndFocus = {
  lockBody: () => void
  unlockBody: () => void
  saveScrollPosition: () => void
  restoreScrollPosition: () => void
  isKeyboardOpen: () => boolean
  focusEditorWithRetries: (session: number) => void
}

export function useViewportAndFocus({
  shellRef,
  phase,
  phaseRef,
  sessionRef,
  editorRef,
  autoFocusPositionRef,
  isCurrentSession,
  requestCancelClose,
  enableDialogChrome = true,
  animatingClass,
}: {
  shellRef: RefObject<HTMLDivElement | null>
  phase: CardPhase
  phaseRef: RefObject<CardPhase>
  sessionRef: RefObject<number>
  editorRef: RefObject<RichEditorHandle | null>
  autoFocusPositionRef: RefObject<RichEditorFocusPosition>
  isCurrentSession: (session: number) => boolean
  requestCancelClose: () => void
  enableDialogChrome?: boolean
  animatingClass: string
}): ViewportAndFocus {
  const savedScrollYRef = useRef(0)
  const bodyOverflowRef = useRef('')
  const bodyPaddingRightRef = useRef('')
  const lockedRef = useRef(false)

  const lockBody = useCallback(() => {
    if (lockedRef.current) return

    lockedRef.current = true
    bodyOverflowRef.current = document.body.style.overflow
    bodyPaddingRightRef.current = document.body.style.paddingRight
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (scrollbarWidth > 0) {
      const currentPadding = bodyPaddingRightRef.current || '0px'
      document.body.style.paddingRight = `calc(${currentPadding} + ${scrollbarWidth}px)`
    }
  }, [])

  const unlockBody = useCallback(() => {
    if (!lockedRef.current) return

    lockedRef.current = false
    document.body.style.overflow = bodyOverflowRef.current
    document.body.style.paddingRight = bodyPaddingRightRef.current
  }, [])

  const saveScrollPosition = useCallback(() => {
    savedScrollYRef.current = window.scrollY
  }, [])

  const restoreScrollPosition = useCallback(() => {
    if (window.scrollY !== savedScrollYRef.current) {
      window.scrollTo(0, savedScrollYRef.current)
    }
  }, [])

  const isKeyboardOpen = useCallback(() => {
    const viewport = window.visualViewport
    return !!viewport && window.innerHeight - viewport.height > KEYBOARD_OPEN_THRESHOLD
  }, [])

  const focusEditorWithRetries = useCallback(
    (session: number) => {
      const tryFocusEditor = (attempts: number) => {
        if (!isCurrentSession(session)) return
        const content = shellRef.current?.querySelector<HTMLElement>('[data-wm-document-editor]')
        if (content?.contains(document.activeElement)) return
        if (attempts <= 0) return

        editorRef.current?.focus(autoFocusPositionRef.current)
        window.setTimeout(() => tryFocusEditor(attempts - 1), AUTO_FOCUS_RETRY_DELAY)
      }
      tryFocusEditor(AUTO_FOCUS_RETRIES)
    },
    [autoFocusPositionRef, editorRef, isCurrentSession, shellRef],
  )

  useEffect(() => {
    if (!enableDialogChrome) return
    if (phase !== 'opening' && phase !== 'edit') return

    const session = sessionRef.current
    const shell = shellRef.current
    if (!shell) return
    return watchDialogViewport(
      shell,
      () => phaseRef.current,
      () => isCurrentSession(session),
      animatingClass,
    )
  }, [animatingClass, enableDialogChrome, isCurrentSession, phase, phaseRef, sessionRef, shellRef])

  useEffect(() => {
    if (!enableDialogChrome) return
    if (phase !== 'edit') return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === 229) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        requestCancelClose()
        return
      }

      if (event.key !== 'Tab') return

      const shell = shellRef.current
      if (!shell) return

      const focusables = getFocusableElements(shell)
      if (focusables.length === 0) {
        event.preventDefault()
        shell.focus()
        return
      }

      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement

      if (event.shiftKey) {
        if (active === first || !shell.contains(active)) {
          event.preventDefault()
          last!.focus()
        }
        return
      }

      if (active === last || !shell.contains(active)) {
        event.preventDefault()
        first!.focus()
      }
    }

    const handleFocusIn = (event: FocusEvent) => {
      if (phaseRef.current !== 'edit') return

      const shell = shellRef.current
      if (!shell) return

      if (event.target instanceof Node && !shell.contains(event.target)) {
        shell.focus({ preventScroll: true })
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    document.addEventListener('focusin', handleFocusIn, true)

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true)
      document.removeEventListener('focusin', handleFocusIn, true)
    }
  }, [enableDialogChrome, phase, phaseRef, requestCancelClose, shellRef])

  useEffect(() => unlockBody, [unlockBody])

  return useMemo(
    () => ({
      lockBody,
      unlockBody,
      saveScrollPosition,
      restoreScrollPosition,
      isKeyboardOpen,
      focusEditorWithRetries,
    }),
    [
      focusEditorWithRetries,
      isKeyboardOpen,
      lockBody,
      restoreScrollPosition,
      saveScrollPosition,
      unlockBody,
    ],
  )
}
