import { Maximize2, MoveHorizontal, MoveVertical, X } from 'lucide-react'
import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type Ref,
  type PointerEvent,
} from 'react'
import { Button } from './button'
import { Dialog } from './dialog'
import { Menu } from './menu'
import './_internal/theme.css'
import styles from './image-viewer.module.css'

/* Adapted from weimo-ui-image 0.1.2 · image-view.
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
const modes = [
  { value: 'actual-size', label: '100%', Icon: Maximize2 },
  { value: 'fit-width', label: '适应宽度', Icon: MoveHorizontal },
  { value: 'fit-height', label: '适应高度', Icon: MoveVertical },
] as const

export type ImageViewerMode = (typeof modes)[number]['value']
export type ImageViewerProps = Omit<ComponentPropsWithoutRef<'figure'>, 'children'> & {
  src?: string
  alt?: string
  imageWidth?: number
  imageHeight?: number
  imageRef?: Ref<HTMLImageElement>
  objectFit?: 'contain' | 'cover'
  placeholder?: ReactNode
  displayMode?: ImageViewerMode
  onDisplayModeChange?: (value: ImageViewerMode) => void
  open?: boolean
  portalContainer?: HTMLElement | null
  onRetry?: () => void
}

function ModeMenu({
  mode,
  change,
  container,
}: {
  mode: ImageViewerMode
  change: (value: ImageViewerMode) => void
  container: HTMLElement | null | undefined
}) {
  const { Icon } = modes.find((item) => item.value === mode)!
  const label = '切换图片展示模式'
  return (
    <Menu
      ariaLabel={label}
      {...(container !== undefined && { portalContainer: container })}
      items={modes.map(({ value, label, Icon }) => ({
        type: 'radio',
        value,
        key: value,
        label,
        icon: <Icon aria-hidden />,
      }))}
      radioGroupProps={{
        value: mode,
        onValueChange(value) {
          const item = modes.find((item) => item.value === value)
          if (item) change(item.value)
        },
      }}
      trigger={
        <Button variant="glass" shape="icon" aria-label={label} className={styles.trigger}>
          <Icon aria-hidden />
        </Button>
      }
    />
  )
}

function usePan(mode: ImageViewerMode | undefined, open: boolean) {
  const drag = useRef<{ id: number; el: HTMLElement; x: number; y: number } | null>(null)
  function stop(e?: PointerEvent<HTMLElement>) {
    const start = drag.current
    if (!start || (e && start.id !== e.pointerId)) return
    drag.current = null
    delete start.el.dataset.dragging
    if (start.el.hasPointerCapture(start.id)) start.el.releasePointerCapture(start.id)
  }
  useLayoutEffect(() => () => stop(), [mode, open])
  return {
    start(e: PointerEvent<HTMLElement>) {
      const el = e.currentTarget
      if (
        !mode ||
        !open ||
        drag.current ||
        e.defaultPrevented ||
        e.button !== 0 ||
        (el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)
      )
        return
      el.setPointerCapture(e.pointerId)
      drag.current = { el, id: e.pointerId, x: e.clientX + el.scrollLeft, y: e.clientY + el.scrollTop }
      el.dataset.dragging = 'true'
      e.preventDefault()
    },
    move(e: PointerEvent<HTMLElement>) {
      const start = drag.current
      if (!start || e.defaultPrevented || e.pointerId !== start.id) return
      start.el.scrollLeft = start.x - e.clientX
      start.el.scrollTop = start.y - e.clientY
      e.preventDefault()
    },
    stop,
  }
}

// Reset failed loads, modal and pointer capture together when the source changes.
export function ImageViewer(props: ImageViewerProps) {
  return <View key={props.src} {...props} />
}

function View({
  src,
  alt = '',
  displayMode,
  objectFit = 'contain',
  imageWidth,
  imageHeight,
  imageRef,
  open = true,
  placeholder = 'No image selected',
  className,
  style,
  onDoubleClick,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  onKeyDown,
  onDisplayModeChange,
  portalContainer,
  onRetry,
  ...props
}: ImageViewerProps) {
  const [failed, setFailed] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [mode, setMode] = useState<ImageViewerMode>('fit-width')
  const pan = usePan(displayMode, open)
  const preview = !!src && !displayMode && !failed
  const portal = portalContainer === undefined ? {} : { portalContainer }
  const frame = (
    <figure
      data-wm-ui=""
      data-display-mode={displayMode}
      data-object-fit={objectFit}
      tabIndex={preview || displayMode ? 0 : undefined}
      aria-haspopup={preview ? 'dialog' : undefined}
      aria-label={preview ? alt || '原图预览' : undefined}
      {...props}
      className={[styles.view, className].filter(Boolean).join(' ')}
      style={{
        ...(!displayMode &&
          imageWidth &&
          imageHeight && { aspectRatio: imageWidth + ' / ' + imageHeight }),
        ...style,
      }}
      onDoubleClick={(e) => {
        onDoubleClick?.(e)
        if (preview && !e.defaultPrevented && e.target instanceof HTMLImageElement) {
          e.currentTarget.focus({ preventScroll: true })
          setExpanded(true)
        }
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (preview && !e.defaultPrevented && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          setExpanded(true)
        }
      }}
      onPointerDown={(e) => {
        onPointerDown?.(e)
        pan.start(e)
      }}
      onPointerMove={(e) => {
        onPointerMove?.(e)
        pan.move(e)
      }}
      onPointerUp={(e) => {
        onPointerUp?.(e)
        pan.stop(e)
      }}
      onLostPointerCapture={(e) => {
        onLostPointerCapture?.(e)
        pan.stop(e)
      }}
      onPointerCancel={(e) => {
        onPointerCancel?.(e)
        pan.stop(e)
      }}
    >
      {src && !failed ? (
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          width={imageWidth}
          height={imageHeight}
          draggable={displayMode ? false : undefined}
          className={styles.image}
          onError={() => setFailed(true)}
        />
      ) : (
        <div className={styles.note} role="note">
          {failed ? (
            <>
              <span>图片加载失败</span>
              <Button
                size="sm"
                onClick={() => {
                  setFailed(false)
                  onRetry?.()
                }}
              >
                重试
              </Button>
            </>
          ) : (
            placeholder
          )}
        </div>
      )}
    </figure>
  )
  if (displayMode && onDisplayModeChange)
    return (
      <div className={styles.inline}>
        <div className={styles.bar}>
          <ModeMenu mode={displayMode} change={onDisplayModeChange} container={portalContainer} />
        </div>
        {frame}
      </div>
    )
  return (
    <>
      {frame}
      {preview && src && (
        <Dialog
          {...portal}
          className={styles.dialog!}
          titleClassName={styles.hidden!}
          title={alt || '原图预览'}
          open={expanded}
          onOpenChange={setExpanded}
          showCloseButton={false}
          toolbarRightSlot={
            <>
              <ModeMenu mode={mode} change={setMode} container={portalContainer} />
              <Button
                shape="icon"
                variant="glass"
                className={styles.trigger}
                aria-label="关闭对话框"
                onClick={() => setExpanded(false)}
              >
                <X aria-hidden />
              </Button>
            </>
          }
        >
          <ImageViewer
            src={src}
            alt={alt}
            className={styles.detail}
            displayMode={mode}
            open={expanded}
          />
        </Dialog>
      )}
    </>
  )
}
