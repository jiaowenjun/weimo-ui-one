import {
  forwardRef,
  useCallback,
  useMemo,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type RefObject,
  type TransitionEvent as ReactTransitionEvent,
} from 'react'
import { flushSync } from 'react-dom'
import { Bold, Check, Heading1, List, Pencil, Quote, X } from 'lucide-react'

import { Button } from './button'
import { fromTiptap, validateAndCanonicalize, type WdfDocument } from 'weimo-wdf'
import styles from './_internal/document-card.module.css'
import './_internal/theme.css'
import {
  RichEditor,
  type RichEditorBlockFormat,
  type RichEditorFocusPosition,
  type EditorOptions,
  type RichEditorSelectionFormat,
} from './_internal/document-editor'
import { DocumentView, type DocumentViewProps } from './document-view'
import { useEditorSession, type SessionOptions } from './_internal/editor-session'
import { useCardMorph } from './_internal/card-morph'
import { useViewportAndFocus } from './_internal/viewport-focus'

import {
  type CardPhase,
  clearShellGeometry,
  hideFromTopLayer,
  inertSiblingsOf,
  KEYBOARD_CLOSE_WAIT,
  MOBILE_VIEWPORT_QUERY,
  showInTopLayer,
  stageVisibilityHandoff,
} from './_internal/card-shell'

/* Adapted from weimo-ui-editor 0.4.3 · WdfCard.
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
export type { WdfDocument } from 'weimo-wdf'
export type DocumentCardMode = 'view' | 'edit'
export type DocumentCardConversionSource = 'change' | 'save'

export type DocumentCardEditStyle = 'auto' | 'dialog' | 'inline'

const ANIMATING_CLASS = styles.animating!
const EDITOR_READY_TIMEOUT = 800
const INLINE_TOOLBAR_EXIT_FADE_DURATION = 60
const INLINE_TOOLBAR_EXIT_DURATION = 200
const INLINE_TOOLBAR_EXIT_FALLBACK = 320

type CloseSource = 'user' | 'external'
type InlineExitGeometry = {
  stage: 'ready' | 'fading' | 'running'
  fromHeight: number
  toHeight: number
  toolbarHeight: number
  toolbarPaddingTop: string
  toolbarPaddingBottom: string
}

// Inline sessions skip opening. Dialog sessions keep the same shell throughout.
const PHASE_TRANSITIONS: Record<CardPhase, readonly CardPhase[]> = {
  view: ['prepare'],
  prepare: ['opening', 'edit', 'view'],
  opening: ['edit', 'view'],
  edit: ['closing'],
  closing: ['view'],
}

// Pin scroll anchoring through the post-layout frame to keep the following cards stationary.
function suppressScrollAnchoringAround(commit: () => void, restoreAfterMs?: number): void {
  const rootStyle = document.documentElement.style
  if (rootStyle.overflowAnchor === 'none') {
    commit()
    return
  }
  rootStyle.overflowAnchor = 'none'
  try {
    commit()
  } finally {
    const restore = () => {
      rootStyle.overflowAnchor = ''
    }
    if (restoreAfterMs !== undefined) {
      window.setTimeout(restore, restoreAfterMs)
    } else {
      window.requestAnimationFrame(() => window.requestAnimationFrame(restore))
      window.setTimeout(restore, 150)
    }
  }
}

function scheduleAfterPaint(callback: () => void): void {
  let called = false
  const run = () => {
    if (called) return
    called = true
    callback()
  }
  window.requestAnimationFrame(run)
  window.setTimeout(run, 80)
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export type DocumentCardProps = Omit<
  ComponentPropsWithoutRef<'div'>,
  'children' | 'title' | 'onChange' | 'value' | 'defaultValue' | 'autoFocus'
> & {
  mode?: DocumentCardMode
  defaultMode?: DocumentCardMode
  onModeChange?: (mode: DocumentCardMode) => void
  readOnly?: boolean
  autoFocus?: boolean
  autoFocusPosition?: RichEditorFocusPosition
  editStyle?: DocumentCardEditStyle
  inlineExitFollowRef?: RefObject<HTMLElement | null>
  title?: ReactNode
  bottomBar?: ReactNode
  actionSlot?: ReactNode
  hideEditEntry?: boolean
  renderProps?: Omit<DocumentViewProps, 'content'>
  editorProps?: EditorOptions
} & SessionOptions

export type DocumentCardHandle = {
  open: () => void
  close: () => void
  focus: (position?: RichEditorFocusPosition) => void
  clear: () => void
  getContent: () => WdfDocument
  getContentHeight: () => number
  getSelectionFormat: () => RichEditorSelectionFormat | null
  setBold: (active: boolean) => boolean
  toggleBold: () => boolean
  setBlockFormat: (format: RichEditorBlockFormat) => boolean
  toggleBlockFormat: (format: Exclude<RichEditorBlockFormat, 'paragraph'>) => boolean
}

export const DocumentCard = forwardRef<DocumentCardHandle, DocumentCardProps>(function DocumentCard(
  {
    autoFocus = false,
    autoFocusPosition = 'end',
    actionSlot,
    bottomBar,
    className,
    defaultMode = 'view',
    defaultValue,
    editStyle = 'auto',
    editorProps,
    hideEditEntry = false,
    inlineExitFollowRef,
    mode,
    onChange,
    save,
    readOnly: locked = false,
    onConversionError,
    onModeChange,
    onSave,
    renderProps,
    style,
    title,
    value,
    ...props
  },
  ref,
) {
  const titleId = useId()
  const [phase, setPhase] = useState<CardPhase>('view')
  const [internalMode, setInternalMode] = useState<DocumentCardMode>(defaultMode)
  const [selectionFormat, setSelectionFormat] = useState<RichEditorSelectionFormat | null>(null)

  const [resolvedEditStyle, setResolvedEditStyle] = useState<'dialog' | 'inline' | null>(null)

  const [inlineToolbarOpen, setInlineToolbarOpen] = useState(false)
  const [inlineExit, setInlineExit] = useState<InlineExitGeometry | null>(null)

  const {
    currentDocument,
    editorRef,
    sessionContent,
    beginSession,
    endSession,
    commitDraft,
    error,
    saving,
    sending,
    composing,
  } = useEditorSession({ value, defaultValue, onChange, onConversionError, onSave, save })
  const validated = useMemo(() => validateAndCanonicalize(currentDocument), [currentDocument])
  const readOnly = locked || !validated.ok
  const editTrigger = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)
  const restoreFocus = useCallback(() => {
    if (!returnFocus.current) return
    returnFocus.current = false
    editTrigger.current?.focus({ preventScroll: true })
  }, [])

  const slotRef = useRef<HTMLDivElement | null>(null)
  const shellRef = useRef<HTMLDivElement | null>(null)
  const toolbarRef = useRef<HTMLElement | null>(null)
  const backdropRef = useRef<HTMLDivElement | null>(null)
  const phaseRef = useRef<CardPhase>('view')
  const timerRef = useRef<number | null>(null)
  const readyTimerRef = useRef<number | null>(null)
  const inlineExitTimerRef = useRef<number | null>(null)
  const inlineExitTokenRef = useRef(0)
  const inlineExitRef = useRef<InlineExitGeometry | null>(null)
  const inlineExitFollowAnimationRef = useRef<Animation | null>(null)
  const inertedRef = useRef<HTMLElement[]>([])
  const closeSourceRef = useRef<CloseSource>('user')
  const sessionRef = useRef(0)
  const resolvedEditStyleRef = useRef<'dialog' | 'inline' | null>(null)

  const isModeControlled = mode !== undefined
  const activeMode = readOnly ? 'view' : isModeControlled ? mode : internalMode

  const onModeChangeRef = useRef(onModeChange)
  const autoFocusRef = useRef(autoFocus)
  const autoFocusPositionRef = useRef(autoFocusPosition)
  const isModeControlledRef = useRef(isModeControlled)
  const currentDocumentRef = useRef(currentDocument)
  const inlineExitFollowTargetRef = useRef(inlineExitFollowRef)

  phaseRef.current = phase
  onModeChangeRef.current = onModeChange
  autoFocusRef.current = autoFocus
  autoFocusPositionRef.current = autoFocusPosition
  isModeControlledRef.current = isModeControlled
  currentDocumentRef.current = validated.ok ? validated.value : currentDocument
  inlineExitRef.current = inlineExit
  inlineExitFollowTargetRef.current = inlineExitFollowRef

  const transitionPhase = useCallback((next: CardPhase): boolean => {
    const current = phaseRef.current
    if (current === next) return false
    if (!PHASE_TRANSITIONS[current].includes(next)) {
      console.warn(`[wdf-card] 忽略非法相位转换 ${current} → ${next}`)
      return false
    }
    phaseRef.current = next
    setPhase(next)
    return true
  }, [])

  const isCurrentSession = useCallback((session: number) => session === sessionRef.current, [])

  const morph = useCardMorph({
    shellRef,
    slotRef,
    phaseRef,
    isCurrentSession,
  })

  const viewportFocus = useViewportAndFocus({
    shellRef,
    phase,
    phaseRef,
    sessionRef,
    editorRef,
    autoFocusPositionRef,
    isCurrentSession,
    requestCancelClose: () => closeEditorRef.current('cancel', 'user'),
    enableDialogChrome: resolvedEditStyle !== 'inline',
    animatingClass: ANIMATING_CLASS,
  })

  const resolveEditStyle = useCallback((): 'dialog' | 'inline' => {
    if (editStyle !== 'auto') return editStyle
    return window.matchMedia(MOBILE_VIEWPORT_QUERY).matches ? 'dialog' : 'inline'
  }, [editStyle])

  const finishSessionMode = useCallback(() => {
    if (closeSourceRef.current === 'user') {
      onModeChangeRef.current?.('view')
      if (!isModeControlledRef.current) {
        setInternalMode('view')
      }
    }
  }, [])

  const resetInlineExitAnimation = useCallback(() => {
    inlineExitTokenRef.current += 1
    if (inlineExitTimerRef.current !== null) {
      window.clearTimeout(inlineExitTimerRef.current)
      inlineExitTimerRef.current = null
    }
    inlineExitRef.current = null
    setInlineExit(null)
  }, [])

  const settleInlineToView = useCallback(() => {
    if (phaseRef.current === 'view') return
    resetInlineExitAnimation()

    suppressScrollAnchoringAround(() => {
      flushSync(() => {
        transitionPhase('view')
        endSession()
        setInlineToolbarOpen(false)
      })
      inlineExitFollowAnimationRef.current?.cancel()
      inlineExitFollowAnimationRef.current = null

      void slotRef.current?.getBoundingClientRect()
    })
    restoreFocus()
    finishSessionMode()
  }, [endSession, finishSessionMode, resetInlineExitAnimation, restoreFocus, transitionPhase])

  // Fade controls first. Reserve the original slot until both height transitions finish.
  const startInlineExitAnimation = useCallback(() => {
    const shell = shellRef.current
    const toolbar = toolbarRef.current
    const slot = slotRef.current
    if (!shell || !toolbar || !slot) {
      transitionPhase('closing')
      settleInlineToView()
      return
    }

    const first = shell.getBoundingClientRect()
    const following = inlineExitFollowTargetRef.current?.current

    const followTarget = following === slot.nextElementSibling ? following : null
    const followTop = followTarget?.getBoundingClientRect().top
    const toolbarStyle = getComputedStyle(toolbar)
    const geometry: InlineExitGeometry = {
      stage: 'ready',
      fromHeight: first.height,
      toHeight: first.height,
      toolbarHeight: toolbar.getBoundingClientRect().height,
      toolbarPaddingTop: toolbarStyle.paddingTop,
      toolbarPaddingBottom: toolbarStyle.paddingBottom,
    }
    const token = ++inlineExitTokenRef.current

    suppressScrollAnchoringAround(() => {
      flushSync(() => {
        setInlineExit(geometry)
        transitionPhase('closing')
      })
      const previousHeight = shell.style.height
      const previousToolbarStyle = toolbar.getAttribute('style')
      const toolbarOpen = shell.dataset.toolbarOpen
      let toHeight: number
      try {
        delete shell.dataset.inlineExitStage
        shell.dataset.phase = 'view'
        shell.dataset.toolbarOpen = 'false'
        shell.style.height = 'auto'
        toolbar.style.height = '0px'
        toolbar.style.paddingBlock = '0px'
        toHeight = shell.getBoundingClientRect().height
      } finally {
        shell.dataset.phase = 'closing'
        shell.dataset.toolbarOpen = toolbarOpen
        shell.dataset.inlineExitStage = 'ready'
        shell.style.height = previousHeight
        if (previousToolbarStyle === null) toolbar.removeAttribute('style')
        else toolbar.setAttribute('style', previousToolbarStyle)
      }

      const nextGeometry: InlineExitGeometry = {
        ...geometry,
        toHeight,
      }
      flushSync(() => setInlineExit(nextGeometry))
      if (followTarget && followTop !== undefined && typeof followTarget.animate === 'function') {
        const heldHeight = Math.max(geometry.fromHeight, toHeight)

        const fromOffset = followTop - followTarget.getBoundingClientRect().top
        inlineExitFollowAnimationRef.current = followTarget.animate(
          [{ translate: `0 ${fromOffset}px` }, { translate: `0 ${toHeight - heldHeight}px` }],
          {
            duration: INLINE_TOOLBAR_EXIT_DURATION,
            easing: 'ease',
            fill: 'both',
            composite: 'add',
          },
        )
        inlineExitFollowAnimationRef.current.pause()
        inlineExitFollowAnimationRef.current.currentTime = 0
      }

      void shell.getBoundingClientRect()
      void slot.getBoundingClientRect()
    })

    scheduleAfterPaint(() => {
      scheduleAfterPaint(() => {
        if (token !== inlineExitTokenRef.current) return
        flushSync(() => {
          setInlineExit((current) => current && { ...current, stage: 'fading' })
        })

        const toolbarGroup = toolbar.firstElementChild
        if (toolbarGroup) void getComputedStyle(toolbarGroup).opacity
        inlineExitTimerRef.current = window.setTimeout(() => {
          if (token !== inlineExitTokenRef.current) return
          flushSync(() => {
            setInlineExit((current) => current && { ...current, stage: 'running' })
          })
          const followAnimation = inlineExitFollowAnimationRef.current
          if (followAnimation) {
            const heightTransition = shell
              .getAnimations()
              .find(
                (animation) =>
                  'transitionProperty' in animation && animation.transitionProperty === 'height',
              )
            followAnimation.play()
            if (heightTransition) {
              const syncStartTime = () => {
                if (
                  token === inlineExitTokenRef.current &&
                  inlineExitFollowAnimationRef.current === followAnimation &&
                  heightTransition.startTime !== null
                ) {
                  followAnimation.startTime = heightTransition.startTime
                }
              }
              syncStartTime()

              void heightTransition.ready.then(syncStartTime, () => {})
            }
          }
          inlineExitTimerRef.current = window.setTimeout(() => {
            if (token !== inlineExitTokenRef.current) return
            inlineExitTimerRef.current = null
            settleInlineToView()
          }, INLINE_TOOLBAR_EXIT_FALLBACK)
        }, INLINE_TOOLBAR_EXIT_FADE_DURATION)
      })
    })
  }, [settleInlineToView, transitionPhase])

  const settleToView = useCallback(() => {
    const shell = shellRef.current
    const slot = slotRef.current
    if (!shell || !slot) return

    if (phaseRef.current !== 'view') {
      flushSync(() => {
        transitionPhase('view')
        endSession()
      })
    }

    hideFromTopLayer(shell)
    hideFromTopLayer(backdropRef.current)
    clearShellGeometry(shell, ANIMATING_CLASS)
    slot.style.height = ''
    viewportFocus.unlockBody()
    for (const element of inertedRef.current) {
      element.removeAttribute('inert')
    }
    inertedRef.current = []
    viewportFocus.restoreScrollPosition()

    // A hidden top-layer shell cannot receive focus until the handoff ends.
    const reveal = stageVisibilityHandoff(shell, slot)
    const restoreHandoff = () => {
      reveal()
      if (phaseRef.current === 'view') restoreFocus()
    }
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(restoreHandoff)
    })
    window.setTimeout(restoreHandoff, 64)

    finishSessionMode()
  }, [endSession, finishSessionMode, restoreFocus, transitionPhase, viewportFocus])

  useEffect(() => {
    const shell = shellRef.current
    const backdrop = backdropRef.current
    return () => {
      inlineExitTokenRef.current += 1
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
      if (readyTimerRef.current !== null) {
        window.clearTimeout(readyTimerRef.current)
      }
      if (inlineExitTimerRef.current !== null) {
        window.clearTimeout(inlineExitTimerRef.current)
      }
      inlineExitFollowAnimationRef.current?.cancel()
      inlineExitFollowAnimationRef.current = null
      hideFromTopLayer(shell)
      hideFromTopLayer(backdrop)
      for (const element of inertedRef.current) {
        element.removeAttribute('inert')
      }
      inertedRef.current = []
    }
  }, [])

  const inlineExiting = inlineExit !== null
  useLayoutEffect(() => {
    if (!inlineExiting) return
    window.addEventListener('resize', settleInlineToView)
    return () => window.removeEventListener('resize', settleInlineToView)
  }, [inlineExiting, settleInlineToView])

  const scheduleCloseFlightAfterBackingCommit = useCallback(
    (session: number, fly: () => void) => {
      timerRef.current = window.setTimeout(() => {
        if (isCurrentSession(session)) {
          fly()
        }
      }, 0)
    },
    [isCurrentSession],
  )

  const startOpening = useCallback(
    (session: number) => {
      const shell = shellRef.current
      if (!shell || !isCurrentSession(session) || phaseRef.current !== 'prepare') {
        return
      }

      if (readyTimerRef.current !== null) {
        window.clearTimeout(readyTimerRef.current)
        readyTimerRef.current = null
      }

      transitionPhase('opening')

      morph.flyToDialog(session, () => {
        transitionPhase('edit')

        if (autoFocusRef.current) {
          viewportFocus.focusEditorWithRetries(session)
        }
      })
    },
    [isCurrentSession, morph, transitionPhase, viewportFocus],
  )

  const enterInlineEdit = useCallback(
    (session: number) => {
      if (!isCurrentSession(session) || phaseRef.current !== 'prepare') {
        return
      }

      if (readyTimerRef.current !== null) {
        window.clearTimeout(readyTimerRef.current)
        readyTimerRef.current = null
      }

      suppressScrollAnchoringAround(() => {
        flushSync(() => {
          transitionPhase('edit')
        })
      })

      scheduleAfterPaint(() => {
        scheduleAfterPaint(() => {
          if (!isCurrentSession(session) || phaseRef.current !== 'edit') {
            return
          }
          suppressScrollAnchoringAround(() => {
            setInlineToolbarOpen(true)
          }, 450)
        })
      })

      if (autoFocusRef.current) {
        viewportFocus.focusEditorWithRetries(session)
      }
    },
    [isCurrentSession, transitionPhase, viewportFocus],
  )

  const handleEditorReady = useCallback(() => {
    if (phaseRef.current !== 'prepare') return

    const session = sessionRef.current
    const inline = resolvedEditStyleRef.current === 'inline'
    readyTimerRef.current = window.setTimeout(() => {
      if (!isCurrentSession(session)) return
      if (inline) {
        enterInlineEdit(session)
      } else {
        startOpening(session)
      }
    }, 50)
  }, [enterInlineEdit, isCurrentSession, startOpening])

  // Resolve the breakpoint once to avoid restarting a draft during resize.
  const openCard = useCallback(() => {
    if (phaseRef.current !== 'view') return

    const shell = shellRef.current
    const slot = slotRef.current
    if (!shell || !slot) return

    resetInlineExitAnimation()

    const style = resolveEditStyle()
    resolvedEditStyleRef.current = style
    setResolvedEditStyle(style)
    const session = ++sessionRef.current
    closeSourceRef.current = 'user'
    transitionPhase('prepare')

    if (style === 'inline') {
      beginSession(currentDocumentRef.current)
      readyTimerRef.current = window.setTimeout(() => {
        if (isCurrentSession(session) && phaseRef.current === 'prepare') {
          console.warn('[wdf-card] editor ready 超时,直接进入编辑')
          enterInlineEdit(session)
        }
      }, EDITOR_READY_TIMEOUT)
      return
    }

    viewportFocus.saveScrollPosition()
    viewportFocus.lockBody()

    const first = morph.captureFoldedRect()
    if (!first) return
    if (inertedRef.current.length === 0) {
      inertedRef.current = inertSiblingsOf(shell, backdropRef.current)
    }

    const topLayerSupported = showInTopLayer(backdropRef.current)
    showInTopLayer(shell)
    if (!topLayerSupported) {
      console.warn('[wdf-card] Popover API 不可用,降级为 fixed 覆盖层')
    }

    morph.fixShellAtFolded(first)
    beginSession(currentDocumentRef.current)

    readyTimerRef.current = window.setTimeout(() => {
      if (isCurrentSession(session) && phaseRef.current === 'prepare') {
        console.warn('[wdf-card] editor ready 超时,直接展开')
        startOpening(session)
      }
    }, EDITOR_READY_TIMEOUT)
  }, [
    beginSession,
    enterInlineEdit,
    isCurrentSession,
    morph,
    resolveEditStyle,
    resetInlineExitAnimation,
    startOpening,
    transitionPhase,
    viewportFocus,
  ])

  const closeEditor = useCallback(
    (source: CloseSource) => {
      if (phaseRef.current !== 'edit') return
      returnFocus.current = source === 'user'
      closeSourceRef.current = source

      if (resolvedEditStyleRef.current === 'inline') {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur()
        }
        if (!prefersReducedMotion()) {
          startInlineExitAnimation()
          return
        }
        transitionPhase('closing')
        settleInlineToView()
        return
      }

      transitionPhase('closing')
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }

      const session = sessionRef.current
      const flyHome = () => morph.flyToFolded(session, settleToView)
      if (viewportFocus.isKeyboardOpen()) {
        timerRef.current = window.setTimeout(() => {
          if (isCurrentSession(session)) {
            flyHome()
          }
        }, KEYBOARD_CLOSE_WAIT)
        return
      }

      scheduleCloseFlightAfterBackingCommit(session, flyHome)
    },
    [
      isCurrentSession,
      morph,
      scheduleCloseFlightAfterBackingCommit,
      settleInlineToView,
      startInlineExitAnimation,
      settleToView,
      transitionPhase,
      viewportFocus,
    ],
  )
  const closeEditorRef = useRef<(intent: 'save' | 'cancel' | 'shortcut', source: CloseSource) => void>(
    () => {},
  )
  closeEditorRef.current = (intent, source) => {
    if (phaseRef.current !== 'edit' || sending.current || composing.current) return
    if (intent === 'cancel') return closeEditor(source)
    const id = sessionRef.current
    commitDraft(intent === 'shortcut' ? 'save' : 'change', () => {
      if (isCurrentSession(id)) closeEditor(source)
    })
  }

  useEffect(() => {
    if (activeMode === 'edit') {
      if (phaseRef.current === 'view') {
        openCard()
      }
      return
    }

    const currentPhase = phaseRef.current
    if (currentPhase === 'view' || currentPhase === 'closing') return

    if (currentPhase === 'edit') {
      closeEditorRef.current('save', 'external')
      return
    }

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (readyTimerRef.current !== null) {
      window.clearTimeout(readyTimerRef.current)
      readyTimerRef.current = null
    }
    closeSourceRef.current = 'external'
    if (resolvedEditStyleRef.current === 'inline') {
      settleInlineToView()
    } else {
      settleToView()
    }
  }, [activeMode, openCard, settleInlineToView, settleToView])

  const requestMode = useCallback(
    (next: DocumentCardMode) => {
      if (next === 'edit' && readOnly) return
      onModeChangeRef.current?.(next)
      if (!isModeControlledRef.current) {
        setInternalMode(next)
      }
    },
    [readOnly],
  )

  useEffect(() => {
    if (resolvedEditStyle !== 'inline' || phase !== 'edit') return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.isComposing ||
        event.keyCode === 229 ||
        composing.current ||
        !shellRef.current?.contains(event.target as Node)
      )
        return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        closeEditorRef.current('cancel', 'user')
      }
    }
    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [composing, phase, resolvedEditStyle])

  const handleSelectionFormatChange = useCallback(
    (format: RichEditorSelectionFormat | null) => {
      setSelectionFormat(format)
      editorProps?.onSelectionFormatChange?.(format)
    },
    [editorProps],
  )

  const handleInlineExitTransitionEnd = useCallback(
    (event: ReactTransitionEvent<HTMLDivElement>) => {
      if (event.currentTarget !== event.target || event.propertyName !== 'height') {
        return
      }
      if (phaseRef.current === 'closing' && inlineExitRef.current?.stage === 'running') {
        settleInlineToView()
      }
    },
    [settleInlineToView],
  )

  const toolbarButtons = [
    {
      key: 'bold',
      label: '切换粗体',
      icon: <Bold />,
      active: selectionFormat?.bold === true,
      action: () => editorRef.current?.toggleBold(),
    },
    {
      key: 'heading',
      label: '切换标题',
      icon: <Heading1 />,
      active: selectionFormat?.block === 'heading',
      action: () => editorRef.current?.toggleBlockFormat('heading'),
    },
    {
      key: 'list',
      label: '切换无序列表',
      icon: <List />,
      active: selectionFormat?.block === 'list',
      action: () => editorRef.current?.toggleBlockFormat('list'),
    },
    {
      key: 'quote',
      label: '切换引用',
      icon: <Quote />,
      active: selectionFormat?.block === 'quote',
      action: () => editorRef.current?.toggleBlockFormat('quote'),
    },
  ] as const

  useImperativeHandle(
    ref,
    () => ({
      open: () => requestMode('edit'),
      close: () => closeEditorRef.current('save', 'user'),
      focus: (position) => {
        if (phaseRef.current !== 'view') {
          editorRef.current?.focus(position)
        }
      },
      clear: () => editorRef.current?.clear(),
      getContent: () => {
        const draft = editorRef.current?.getContent()
        if (!draft) return currentDocumentRef.current

        const result = fromTiptap(draft)
        return result.ok ? result.value : currentDocumentRef.current
      },
      getContentHeight: () => {
        if (phaseRef.current !== 'view') {
          return editorRef.current?.getContentHeight() ?? 0
        }
        return slotRef.current?.getBoundingClientRect().height ?? 0
      },
      getSelectionFormat: () => editorRef.current?.getSelectionFormat() ?? null,
      setBold: (active) => editorRef.current?.setBold(active) ?? false,
      toggleBold: () => editorRef.current?.toggleBold() ?? false,
      setBlockFormat: (format) => editorRef.current?.setBlockFormat(format) ?? false,
      toggleBlockFormat: (format) => editorRef.current?.toggleBlockFormat(format) ?? false,
    }),
    [editorRef, requestMode],
  )

  const editing = phase !== 'view'
  const dialogEditing = editing && resolvedEditStyle === 'dialog'

  return (
    <div
      data-wm-ui=""
      className={[styles.root, className].filter(Boolean).join(' ')}
      ref={slotRef}
      style={
        inlineExit
          ? {
              ...style,
              height: Math.max(inlineExit.fromHeight, inlineExit.toHeight),
            }
          : style
      }
      {...props}
    >
      <div
        aria-hidden="true"
        className={styles.backdrop}
        data-visible={
          resolvedEditStyle === 'dialog' && (phase === 'opening' || phase === 'edit')
            ? 'true'
            : undefined
        }
        onClick={() => closeEditorRef.current('cancel', 'user')}
        ref={backdropRef}
      />

      <div
        aria-labelledby={dialogEditing && title ? titleId : undefined}
        aria-label={dialogEditing && !title ? '编辑文档' : undefined}
        aria-modal={dialogEditing ? true : undefined}
        className={styles.card}
        data-edit-style={resolvedEditStyle ?? undefined}
        data-inline-exit-stage={inlineExit?.stage}
        data-phase={phase}
        data-toolbar-open={inlineToolbarOpen ? 'true' : 'false'}
        inert={inlineExit ? true : undefined}
        onTransitionEnd={handleInlineExitTransitionEnd}
        ref={shellRef}
        role={dialogEditing ? 'dialog' : undefined}
        style={
          inlineExit
            ? {
                height: inlineExit.stage === 'running' ? inlineExit.toHeight : inlineExit.fromHeight,
              }
            : undefined
        }
        tabIndex={-1}
      >
        <header className={styles.header}>
          <span className={styles.title} id={titleId}>
            {title}
          </span>
          {actionSlot !== undefined && actionSlot !== null ? (
            <div className={styles.actionSlot}>{actionSlot}</div>
          ) : null}
          {phase === 'view' ? (
            hideEditEntry ? null : (
              <Button
                variant="transparent"
                shape="icon"
                aria-label="切换到编辑模式"
                ref={editTrigger}
                disabled={readOnly}
                onClick={() => requestMode('edit')}
                size="sm"
              >
                <Pencil />
              </Button>
            )
          ) : (
            <div aria-label="编辑操作" className={styles.actions} role="group">
              <Button
                variant="transparent"
                shape="icon"
                aria-label="取消编辑"
                disabled={phase !== 'edit' || saving}
                onClick={() => closeEditorRef.current('cancel', 'user')}
                size="sm"
              >
                <X />
              </Button>
              <Button
                variant="transparent"
                shape="icon"
                aria-label="保存编辑"
                disabled={phase !== 'edit' || saving}
                onClick={() => closeEditorRef.current('save', 'user')}
                size="sm"
              >
                <Check />
              </Button>
            </div>
          )}
        </header>

        {saving && (
          <p className={styles.error} role="status">
            保存中…
          </p>
        )}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <div className={styles.body}>
          <div className={styles.render}>
            <DocumentView {...renderProps} content={currentDocument} />
          </div>
          {sessionContent && (
            <div
              className={styles.editorLayer}
              onCompositionStartCapture={() => {
                composing.current = true
              }}
              onCompositionEndCapture={() => {
                composing.current = false
              }}
            >
              <RichEditor
                {...editorProps}
                disabled={editorProps?.disabled || saving}
                defaultValue={sessionContent}
                onReady={handleEditorReady}
                onSave={() => closeEditorRef.current('shortcut', 'user')}
                onSelectionFormatChange={handleSelectionFormatChange}
                ref={editorRef}
              />
            </div>
          )}
        </div>

        {bottomBar !== undefined && bottomBar !== null ? (
          <div className={styles.bottomBar}>{bottomBar}</div>
        ) : null}

        <footer
          aria-label="编辑工具栏"
          className={styles.toolbar}
          inert={phase !== 'edit'}
          ref={toolbarRef}
          style={
            inlineExit && inlineExit.stage !== 'running'
              ? {
                  height: inlineExit.toolbarHeight,
                  paddingTop: inlineExit.toolbarPaddingTop,
                  paddingBottom: inlineExit.toolbarPaddingBottom,
                }
              : undefined
          }
        >
          <div aria-label="编辑操作" className={styles.toolbarGroup} role="group">
            {toolbarButtons.map((button) => (
              <Button
                variant="transparent"
                shape="icon"
                aria-pressed={button.active}
                aria-label={button.label}
                disabled={phase !== 'edit' || !selectionFormat || saving}
                key={button.key}
                onClick={button.action}
                onPointerDown={(event) => event.preventDefault()}
                size="sm"
              >
                {button.icon}
              </Button>
            ))}
          </div>
        </footer>
      </div>
    </div>
  )
})

DocumentCard.displayName = 'DocumentCard'
