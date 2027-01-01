import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from 'react'
import { Check, Clipboard, FileImage, RotateCcw, X, Square } from 'lucide-react'
import { Button } from './button'
import { ImageViewer } from './image-viewer'
import {
  accepts,
  clipboardImage,
  inspectImage,
  pastedImage,
  transferred,
  type ImageFile,
} from './_internal/image-file'
import './_internal/theme.css'
import styles from './image-uploader.module.css'

/* Adapted from weimo-ui-image 0.1.2 · image-uploader.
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
export type ImageUploaderActionApi = {
  hasFile: boolean
  canPasteClipboardImage: boolean
  canCheck: boolean
  select: () => void
  paste: () => void
  close: () => void
  check: () => void
  cancel: () => void
}
export type ImageUploaderProps = Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'onChange'> & {
  file?: File | null
  onFileChange?: (file: File | null) => void
  onActionsChange?: (actions: ImageUploaderActionApi) => void
  onCheck?: () => void
  upload?: (file: File, signal: AbortSignal) => Promise<string | void>
  onUploaded?: (file: File, result: string | void) => void
  panelClassName?: string
  description?: string
  clipboardSourceLabel?: string
  inputProps?: Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'onChange'>
}
type Status = 'idle' | 'uploading' | 'failed' | 'done'

function usePreview(file: File | null) {
  const [preview, set] = useState<({ file: File; src: string } & ImageFile) | null>(null)
  const [error, fail] = useState<File | null>(null)
  useLayoutEffect(() => {
    set(null)
    fail(null)
    if (!file) return
    const task = new AbortController()
    let src: string | undefined
    inspectImage(file, task.signal)
      .then((size) => {
        if (task.signal.aborted) return
        src = URL.createObjectURL(file)
        set({ file, src, ...size })
      })
      .catch(() => {
        if (!task.signal.aborted) fail(file)
      })
    return () => {
      task.abort()
      if (src) URL.revokeObjectURL(src)
    }
  }, [file])
  return { preview: preview?.file === file ? preview : null, invalid: !!file && file === error }
}

export function ImageUploader({
  file: controlled,
  onFileChange,
  onActionsChange,
  onCheck,
  upload,
  onUploaded,
  className,
  panelClassName,
  title = '上传图片',
  description = '拖放、选择或粘贴图片',
  clipboardSourceLabel = '来自剪贴板',
  inputProps = {},
  onClick,
  onKeyDown,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  ...props
}: ImageUploaderProps) {
  const [local, setLocal] = useState<File | null>(null)
  const file = controlled === undefined ? local : controlled
  const [pasted, setPasted] = useState<File | null>(null)
  const [message, report] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [dragging, drag] = useState(false)
  const depth = useRef(0)
  const input = useRef<HTMLInputElement>(null)
  const picking = useRef<AbortController | null>(null)
  const sending = useRef<AbortController | null>(null)
  const { preview, invalid } = usePreview(file)
  const busy = status === 'uploading'
  const disabled = !!inputProps.disabled
  const canPaste =
    !disabled &&
    !file &&
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.read === 'function'
  const canCheck = !!preview && !busy && !!(upload || onCheck)
  const change = useCallback(
    (next: File | null) => {
      if (controlled === undefined) setLocal(next)
      onFileChange?.(next)
    },
    [controlled, onFileChange],
  )

  useLayoutEffect(() => {
    setStatus('idle')
    setPasted((previous) => (previous === file ? previous : null))
    report('')
    drag(false)
    depth.current = 0
    return () => {
      picking.current?.abort()
      sending.current?.abort()
      picking.current = null
      sending.current = null
    }
  }, [file])

  const choose = useCallback(
    async (source: File | Promise<File | undefined>, paste = false) => {
      if (file || disabled) return
      picking.current?.abort()
      const task = new AbortController()
      picking.current = task
      report('')
      try {
        const picked = await source
        if (task.signal.aborted) return
        if (!picked) {
          report('剪贴板中没有可用图片')
          return
        }
        await inspectImage(picked, task.signal)
        if (task.signal.aborted) return
        setPasted(paste ? picked : null)
        change(picked)
      } catch {
        if (!task.signal.aborted)
          report(paste ? '无法粘贴图片，请检查剪贴板或选择文件' : '无法读取图片，请选择有效的图片文件')
      } finally {
        if (picking.current === task) picking.current = null
      }
    },
    [change, file, disabled],
  )
  useEffect(() => {
    if (file || disabled) return
    const paste = (event: ClipboardEvent) => {
      const next = pastedImage(event)
      if (!next) return
      event.preventDefault()
      void choose(next, true)
    }
    window.addEventListener('paste', paste)
    return () => window.removeEventListener('paste', paste)
  }, [file, disabled, choose])

  function cancel() {
    picking.current?.abort()
    sending.current?.abort()
    sending.current = null
    setStatus('idle')
    report('')
  }
  function clear() {
    cancel()
    setPasted(null)
    change(null)
  }
  async function check() {
    if (!file || !canCheck || sending.current) return
    if (!upload) {
      onCheck?.()
      return
    }
    const task = new AbortController()
    sending.current = task
    setStatus('uploading')
    let result: string | void
    try {
      result = await upload(file, task.signal)
    } catch {
      if (!task.signal.aborted) setStatus('failed')
      return
    } finally {
      if (sending.current === task) sending.current = null
    }
    if (task.signal.aborted) return
    setStatus('done')
    onUploaded?.(file, result)
  }

  // Keep external toolbars stable even when the host passes inline callbacks.
  const handlers = useRef({ choose, clear, check, cancel })
  useLayoutEffect(() => {
    handlers.current = { choose, clear, check, cancel }
  })
  const actions = useMemo<ImageUploaderActionApi>(
    () => ({
      hasFile: !!file,
      canPasteClipboardImage: canPaste,
      canCheck,
      select: () => input.current?.click(),
      paste: () => {
        if (canPaste) void handlers.current.choose(clipboardImage(), true)
      },
      close: () => handlers.current.clear(),
      check: () => void handlers.current.check(),
      cancel: () => handlers.current.cancel(),
    }),
    [file, canPaste, canCheck],
  )
  useEffect(() => {
    onActionsChange?.(actions)
  }, [actions, onActionsChange])
  const canPick = !file && !disabled
  function canDrop(data: DataTransfer) {
    return (
      canPick &&
      (Array.from(data.items).some(
        (item) => item.kind === 'file' && (!item.type || item.type.startsWith('image/')),
      ) ||
        Array.from(data.files).some(accepts))
    )
  }

  return (
    <div
      {...props}
      data-wm-ui=""
      className={[styles.root, className].filter(Boolean).join(' ')}
      data-drag-over={dragging || undefined}
      data-state={file ? 'ready' : 'initial'}
      data-upload={status}
      onClick={(e) => {
        onClick?.(e)
        if (
          canPick &&
          !e.defaultPrevented &&
          e.target !== input.current &&
          !(e.target as Element).closest('button')
        )
          actions.select()
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (
          canPick &&
          !e.defaultPrevented &&
          e.target === e.currentTarget &&
          (e.key === 'Enter' || e.key === ' ')
        ) {
          e.preventDefault()
          actions.select()
        }
      }}
      onDragEnter={(e) => {
        onDragEnter?.(e)
        if (e.defaultPrevented || !canDrop(e.dataTransfer)) return
        e.preventDefault()
        depth.current++
        drag(true)
      }}
      onDragOver={(e) => {
        onDragOver?.(e)
        if (e.defaultPrevented || !canDrop(e.dataTransfer)) return
        e.preventDefault()
        e.dataTransfer.dropEffect = 'copy'
        drag(true)
      }}
      onDragLeave={(e) => {
        onDragLeave?.(e)
        if (!e.defaultPrevented && --depth.current <= 0) {
          depth.current = 0
          drag(false)
        }
      }}
      onDrop={(e) => {
        onDrop?.(e)
        if (e.defaultPrevented) return
        drag(false)
        depth.current = 0
        const picked = transferred(e.dataTransfer)
        if (!picked && !e.dataTransfer.files.length && !e.dataTransfer.types.includes('Files')) return
        e.preventDefault()
        if (!canPick) return
        if (picked) void choose(picked)
        else report('请选择图片文件')
      }}
    >
      <div className={[styles.panel, panelClassName].filter(Boolean).join(' ')}>
        {!file ? (
          <>
            <input
              {...inputProps}
              ref={input}
              aria-label={inputProps['aria-label'] ?? title}
              type="file"
              accept={inputProps.accept ?? 'image/*'}
              className={[styles.input, inputProps.className].filter(Boolean).join(' ')}
              onChange={(e) => {
                const next = e.currentTarget.files?.[0]
                e.currentTarget.value = ''
                if (next) void choose(next)
              }}
            />
            <span className={styles.title}>{title}</span>
            <small>{description}</small>
          </>
        ) : preview ? (
          <ImageViewer
            className={styles.preview}
            src={preview.src}
            alt={file.name}
            imageWidth={preview.width}
            imageHeight={preview.height}
            style={{
              width: 'min(100%, calc(min(70vh, 100vw - 36px) * ' + preview.width / preview.height + '))',
            }}
          />
        ) : invalid ? (
          <span role="alert">无法预览此图片</span>
        ) : (
          <span role="status">读取图片中…</span>
        )}
      </div>
      {message && <small role="alert">{message}</small>}
      {!onActionsChange && (
        <div className={styles.actions}>
          {file ? (
            <>
              <span className={styles.name} title={file.name}>
                {file === pasted ? clipboardSourceLabel : file.name}
              </span>
              <Button shape="icon" variant="glass" aria-label="清除图片" onClick={clear}>
                <X />
              </Button>
              {busy ? (
                <Button shape="icon" variant="glass" aria-label="取消上传" onClick={cancel}>
                  <Square />
                </Button>
              ) : (
                (upload || onCheck) && (
                  <Button
                    shape="icon"
                    variant="glass"
                    aria-label={status === 'failed' ? '重试上传' : '确认图片'}
                    disabled={!canCheck}
                    onClick={actions.check}
                  >
                    {status === 'failed' ? <RotateCcw /> : <Check />}
                  </Button>
                )
              )}
            </>
          ) : (
            <>
              <Button
                shape="icon"
                variant="glass"
                aria-label="选择文件"
                disabled={disabled}
                onClick={actions.select}
              >
                <FileImage />
              </Button>
              <Button
                shape="icon"
                variant="glass"
                aria-label="粘贴图片"
                disabled={!canPaste}
                onClick={actions.paste}
              >
                <Clipboard />
              </Button>
            </>
          )}
        </div>
      )}
      {status === 'failed' ? (
        <small role="alert">上传失败，请重试</small>
      ) : (
        status !== 'idle' && <small role="status">{busy ? '上传中…' : '上传成功'}</small>
      )}
    </div>
  )
}
