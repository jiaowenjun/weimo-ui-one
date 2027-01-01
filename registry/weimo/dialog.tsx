import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type SubmitEvent,
} from 'react'
import * as Modal from '@radix-ui/react-dialog'
import './_internal/theme.css'
import styles from './dialog.module.css'

/* Adapted from weimo-ui-core 0.4.0 · composites/action-dialog (ActionDialog).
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

export type DialogProps = {
  trigger?: ReactElement
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (next: boolean) => void
  portalContainer?: HTMLElement | null
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  className?: string
  titleClassName?: string
  showCloseButton?: boolean
  closeLabel?: string
  toolbarLabel?: string
  toolbarRightSlot?: ReactNode
  bottomBarLabel?: string
  bottomBarLeftSlot?: ReactNode
  bottomBarRightSlot?: ReactNode
  onSubmit?: (data: FormData) => void | Promise<void>
  submitLabel?: string
  errorMessage?: string
}

// Keep the original button and ref through the CLI's JSX transforms.
const slot = { asChild: true }

function Mark({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

export function Dialog({
  trigger,
  open,
  defaultOpen = false,
  onOpenChange,
  portalContainer,
  title,
  description,
  children,
  className,
  titleClassName,
  showCloseButton = true,
  closeLabel = '关闭对话框',
  toolbarLabel = '对话框工具栏',
  toolbarRightSlot,
  bottomBarLabel = '对话框底部操作栏',
  bottomBarLeftSlot,
  bottomBarRightSlot,
  onSubmit,
  submitLabel = '保存',
  errorMessage = '保存失败，请重试。',
}: DialogProps) {
  const [expanded, setExpanded] = useState(defaultOpen)
  const ready = portalContainer !== null
  const visible = ready && (open ?? expanded)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const request = useRef<symbol | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const footer = !!(bottomBarLeftSlot || bottomBarRightSlot || onSubmit)

  if (!visible && (pending || failed)) {
    setPending(false)
    setFailed(false)
  }
  useLayoutEffect(() => {
    // A parent can close and reopen a controlled dialog before a save resolves.
    return () => {
      request.current = null
    }
  }, [visible])

  function change(next: boolean) {
    if (request.current || next === visible) return
    if (open === undefined) setExpanded(next)
    onOpenChange?.(next)
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    event.stopPropagation()
    if (!visible || request.current || !onSubmit) return
    const token = Symbol()
    request.current = token
    setPending(true)
    setFailed(false)
    try {
      await onSubmit(new FormData(event.currentTarget))
    } catch {
      if (request.current === token) {
        request.current = null
        setPending(false)
        setFailed(true)
      }
      return
    }
    if (request.current !== token) return
    request.current = null
    setPending(false)
    change(false)
  }

  const body = (
    <>
      <div className={styles.panel} data-footer={footer || undefined}>
        {description != null && <Modal.Description>{description}</Modal.Description>}
        {children}
        {failed && (
          <div role="alert" className={styles.error}>
            {errorMessage}
          </div>
        )}
      </div>
      {footer && (
        <div role="group" aria-label={bottomBarLabel} className={styles.bottom}>
          <div>{bottomBarLeftSlot}</div>
          <div>
            {bottomBarRightSlot}
            {onSubmit && (
              <button type="submit" disabled={pending} className={styles.icon} aria-label={submitLabel}>
                <Mark>
                  <path d="M20 6 9 17l-5-5" />
                </Mark>
              </button>
            )}
          </div>
        </div>
      )}
    </>
  )

  return (
    <Modal.Root open={visible} onOpenChange={change}>
      {trigger && (
        <Modal.Trigger {...slot} disabled={!ready}>
          {trigger}
        </Modal.Trigger>
      )}
      {ready && (
        <Modal.Portal container={portalContainer}>
          <Modal.Overlay className={styles.backdrop} data-wm-ui="" />
          <div className={styles.viewport} data-state={visible ? 'open' : 'closed'}>
            <Modal.Content
              data-wm-ui=""
              aria-busy={pending}
              className={[styles.popup, className].filter(Boolean).join(' ')}
              onOpenAutoFocus={(event) => {
                const el = (event.target as HTMLElement).ownerDocument.activeElement
                opener.current = el instanceof HTMLElement ? el : null
              }}
              onCloseAutoFocus={(event) => {
                if (!trigger && opener.current?.isConnected) {
                  event.preventDefault()
                  opener.current.focus({ preventScroll: true })
                }
              }}
              onEscapeKeyDown={(event) => {
                event.stopPropagation()
                if (request.current) event.preventDefault()
              }}
              onInteractOutside={(event) => {
                if (request.current) event.preventDefault()
              }}
            >
              <div role="group" aria-label={toolbarLabel} className={styles.bar}>
                <Modal.Title className={[styles.title, titleClassName].filter(Boolean).join(' ')}>
                  {title}
                </Modal.Title>
                <div>
                  {toolbarRightSlot}
                  {showCloseButton && (
                    <Modal.Close
                      type="button"
                      disabled={pending}
                      aria-label={closeLabel}
                      className={styles.icon}
                    >
                      <Mark>
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </Mark>
                    </Modal.Close>
                  )}
                </div>
              </div>
              {onSubmit ? (
                <form className={styles.form} onSubmit={submit}>
                  {body}
                </form>
              ) : (
                body
              )}
            </Modal.Content>
          </div>
        </Modal.Portal>
      )}
    </Modal.Root>
  )
}
