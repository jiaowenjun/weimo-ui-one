import { X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { WdfDocument } from 'weimo-wdf'
import { Button } from './button'
import { DocumentCard, type DocumentCardMode, type DocumentCardProps } from './document-card'
import './_internal/theme.css'
import styles from './composer.module.css'

/* Adapted from weimo-ui-editor 0.4.3 · CardComposer and ComposerShell.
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
export type ComposerProps = Pick<
  DocumentCardProps,
  | 'renderProps'
  | 'editorProps'
  | 'onConversionError'
  | 'bottomBar'
  | 'actionSlot'
  | 'hideEditEntry'
  | 'onModeChange'
> & {
  clientId: string
  autoEnterEdit?: boolean
  isClosing?: boolean
  onExitAnimationEnd?: () => void
  onCancel?: () => void
  onSave?: (document: WdfDocument, signal: AbortSignal) => void | Promise<void>
  title?: ReactNode
  cancelLabel?: string
  className?: string
  style?: CSSProperties
}

function empty(doc: WdfDocument) {
  const { content } = doc.root
  if (content.length === 0) return true
  const [block] = content
  return (
    content.length === 1 && block?.type === 'paragraph' && block.content.every((run) => !run.text.trim())
  )
}

// Change clientId to start a fresh draft and retire any in-flight save.
export function Composer(props: ComposerProps) {
  return <Draft key={props.clientId} {...props} />
}

function Draft({
  clientId,
  autoEnterEdit = true,
  isClosing,
  onExitAnimationEnd,
  onCancel,
  onSave,
  title = '新建笔记',
  cancelLabel = '收起新建',
  className,
  style,
  onModeChange,
  ...options
}: ComposerProps) {
  const [mode, setMode] = useState<DocumentCardMode>(autoEnterEdit ? 'edit' : 'view')
  const [doc, setDoc] = useState(WdfDocument.empty)
  const saved = useRef(false)
  const [closed, setClosed] = useState(false)
  const [localExit, setLocalExit] = useState(false)
  const closing = isClosing ?? localExit
  const [settled, setSettled] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const onExit = useRef(onExitAnimationEnd)
  useLayoutEffect(() => {
    onExit.current = onExitAnimationEnd
  })
  useEffect(() => {
    let live = true
    let frame = 0
    const finish = () => {
      if (!live) return
      live = false
      if (closing) {
        if (isClosing === undefined) setClosed(true)
        onExit.current?.()
      } else setSettled(true)
    }
    // Observe only the shell's animation, independent of card height transitions.
    frame = requestAnimationFrame(() => {
      if (!live) return
      const animations = root.current?.getAnimations() ?? []
      if (animations.length === 0) {
        finish()
        return
      }
      void Promise.allSettled(animations.map((animation) => animation.finished)).then(finish)
    })
    const timer = window.setTimeout(finish, 360)
    return () => {
      live = false
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [closing, isClosing])
  function dismiss() {
    if (closing) return
    const active = document.activeElement
    if (active instanceof HTMLElement && root.current?.contains(active)) active.blur()
    if (isClosing === undefined) setLocalExit(true)
    onCancel?.()
  }
  if (closed) return null
  return (
    <div
      data-wm-ui=""
      data-client-id={clientId}
      ref={root}
      className={[styles.root, className].filter(Boolean).join(' ')}
      style={style}
      data-settled={(settled && !closing) || undefined}
      data-state={closing ? 'closing' : undefined}
      inert={closing}
    >
      <div className={styles.frame}>
        <div className={styles.inner}>
          {mode === 'view' && !saved.current && (
            <Button
              shape="icon"
              variant="transparent"
              aria-label={cancelLabel}
              size="sm"
              className={styles.close!}
              onClick={dismiss}
              disabled={closing}
            >
              <X />
            </Button>
          )}
          <DocumentCard
            {...options}
            title={title}
            defaultMode={autoEnterEdit ? 'edit' : 'view'}
            value={doc}
            save={async (next, signal) => {
              if (!empty(next)) await onSave?.(next, signal)
            }}
            onChange={(next) => {
              if (empty(next)) return
              saved.current = true
              setDoc(next)
            }}
            onModeChange={(next) => {
              setMode(next)
              onModeChange?.(next)
              if (next === 'view' && !saved.current) dismiss()
            }}
          />
        </div>
      </div>
    </div>
  )
}
