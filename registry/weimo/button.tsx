import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useId,
  type ComponentPropsWithRef,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
} from 'react'
import './_internal/theme.css'
import styles from './button.module.css'

type IconName = { 'aria-label': string } | { 'aria-labelledby': string }
type SingleAction = { onRemove?: never; removeLabel?: never }
type Plain = {
  prefixIcon?: never
  suffixIcon?: never
  suffixCollapsed?: never
  animateWidth?: never
} & SingleAction
type Pill = {
  shape: 'pill'
  prefixIcon?: ReactElement | null
  suffixIcon?: ReactElement
  suffixCollapsed?: boolean
  animateWidth?: boolean
} & (SingleAction | { onRemove: MouseEventHandler<HTMLButtonElement>; removeLabel: string })

export type ButtonProps = ComponentPropsWithRef<'button'> & {
  children: ReactNode
  variant?: 'default' | 'solid' | 'transparent' | 'glass'
  size?: 'xs' | 'sm' | 'md' | 'lg'
  tooltip?: string
  bordered?: boolean
} & (({ shape?: 'default' } & Plain) | ({ shape: 'icon' } & IconName & Plain) | Pill)

// Use the browser's top layer so scroll containers cannot clip a hint.
function connectTooltip(tip: HTMLSpanElement | null) {
  const button = tip?.parentElement
  if (!tip || !button || !tip.showPopover) return
  const controller = new AbortController()
  const { signal } = controller
  let timer: number | undefined
  let visible: AbortController | undefined
  const close = () => {
    window.clearTimeout(timer)
    visible?.abort()
    if (tip.matches(':popover-open')) tip.hidePopover()
  }
  const open = () => {
    if (!tip.isConnected || button.matches(':disabled') || tip.matches(':popover-open')) return
    const rect = button.getBoundingClientRect()
    tip.showPopover()
    const { offsetWidth: w, offsetHeight: h } = tip
    tip.style.left = Math.max(8, Math.min(rect.left + (rect.width - w) / 2, innerWidth - w - 8)) + 'px'
    tip.style.top = (rect.top > h + 8 ? rect.top - h - 6 : rect.bottom + 6) + 'px'
    visible = new AbortController()
    const options = { signal: visible.signal, capture: true }
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') close()
      },
      options,
    )
    window.addEventListener('scroll', close, options)
    window.addEventListener('resize', close, options)
  }
  const enter = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') timer = window.setTimeout(open, 600)
  }
  const focus = () => {
    if (button.matches(':focus-visible')) open()
  }
  button.addEventListener('pointerenter', enter, { signal })
  button.addEventListener('focus', focus, { signal })
  for (const type of ['pointerleave', 'pointerdown', 'blur'])
    button.addEventListener(type, close, { signal })
  return () => {
    close()
    controller.abort()
  }
}

function luminance(r: number, g: number, b: number) {
  const linear = (byte: number) => {
    const c = byte / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

// A transparent pixel exposes the next layer. A protected image instead needs
// a solid surface: the color of its parent says nothing about the visible image.
type Media = HTMLImageElement | HTMLCanvasElement | HTMLVideoElement
function isMedia(node: EventTarget | null): node is Media {
  return (
    node instanceof HTMLImageElement ||
    node instanceof HTMLCanvasElement ||
    node instanceof HTMLVideoElement
  )
}

function sample(media: Media, rect: DOMRect, ctx: CanvasRenderingContext2D) {
  const [width, height] =
    media instanceof HTMLImageElement
      ? [media.naturalWidth, media.naturalHeight]
      : media instanceof HTMLVideoElement
        ? [media.videoWidth, media.videoHeight]
        : [media.width, media.height]
  const box = media.getBoundingClientRect()
  if (!width || !height || !box.width || !box.height) return
  const { objectFit, objectPosition } = getComputedStyle(media)
  const fit = Math.min(box.width / width, box.height / height)
  let scale = 0 // object-fit: fill uses independent x/y scales
  if (objectFit === 'cover') scale = Math.max(box.width / width, box.height / height)
  if (objectFit === 'contain') scale = fit
  if (objectFit === 'scale-down') scale = Math.min(1, fit)
  if (objectFit === 'none') scale = 1
  const w = scale ? width * scale : box.width
  const h = scale ? height * scale : box.height
  const [px, py] = objectPosition.split(' ')
  const offset = (position = '50%', space: number) =>
    position.endsWith('%') ? (parseFloat(position) * space) / 100 : parseFloat(position) || 0
  const x = box.x + offset(px, box.width - w)
  const y = box.y + offset(py, box.height - h)
  const positions = [
    [0.5, 0.5],
    [0.18, 0.18],
    [0.82, 0.18],
    [0.18, 0.82],
    [0.82, 0.82],
  ] as const
  ctx.clearRect(0, 0, 5, 1)
  let n = 0
  for (const [u, v] of positions) {
    const sx = Math.floor(((rect.x + rect.width * u - x) * width) / w)
    const sy = Math.floor(((rect.y + rect.height * v - y) * height) / h)
    if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue
    ctx.drawImage(media, sx, sy, 1, 1, n++, 0, 1, 1)
  }
  if (!n) return
  const pixels = ctx.getImageData(0, 0, n, 1).data
  let sum = 0,
    weight = 0
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3]!
    sum += luminance(pixels[i]!, pixels[i + 1]!, pixels[i + 2]!) * alpha
    weight += alpha
  }
  return weight ? sum / weight : undefined
}

// Average CSS gradient stops on the nearest painted layer.
function painted(node: Element) {
  const { backgroundImage, backgroundColor } = getComputedStyle(node)
  const colors = (backgroundImage + ' ' + backgroundColor).matchAll(
    /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/g,
  )
  let r = 0,
    g = 0,
    b = 0,
    weight = 0
  for (const [, red, green, blue, opacity] of colors) {
    const alpha = Number(opacity ?? 1)
    if (alpha <= 0.05) continue
    r += Number(red) * alpha
    g += Number(green) * alpha
    b += Number(blue) * alpha
    weight += alpha
  }
  if (weight) return luminance(r / weight, g / weight, b / weight)
}

function watchGlass(element: HTMLElement) {
  const doc = element.ownerDocument
  let context: CanvasRenderingContext2D | null = null
  const blocked = new WeakMap<HTMLImageElement, string>()
  const mediaPresent = () =>
    doc.images.length ||
    doc.getElementsByTagName('canvas').length ||
    doc.getElementsByTagName('video').length
  function read() {
    const explicit = element.closest<HTMLElement>('[data-wm-backdrop]')?.dataset.wmBackdrop
    if (explicit === 'light' || explicit === 'dark') return explicit === 'light' ? 1 : 0
    if (mediaPresent()) {
      const rect = element.getBoundingClientRect()
      const stack = doc.elementsFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
      const index = stack.indexOf(element)
      if (index >= 0) {
        for (const layer of stack.slice(index + 1)) {
          if (isMedia(layer)) {
            if (layer instanceof HTMLImageElement && blocked.get(layer) === layer.currentSrc) return null
            if (!context) {
              const canvas = doc.createElement('canvas')
              canvas.width = 5
              canvas.height = 1
              context = canvas.getContext('2d', { willReadFrequently: true })
            }
            if (!context) return null
            try {
              const value = sample(layer, rect, context)
              if (value !== undefined) return value
            } catch {
              // A tainted buffer must never be reused for a later same-origin image.
              if (layer instanceof HTMLImageElement) blocked.set(layer, layer.currentSrc)
              context = null
              return null
            }
          }
          const color = painted(layer)
          if (color !== undefined) return color
        }
      }
    }
    for (let node = element.parentElement; node; node = node.parentElement) {
      const value = painted(node)
      if (value !== undefined) return value
    }
  }
  let frame = 0
  function update() {
    const value = read()
    const tone =
      value === undefined ? undefined : value === null ? 'opaque' : value < 0.5 ? 'dark' : 'light'
    if (element.dataset.wmTone !== tone) {
      if (tone) element.dataset.wmTone = tone
      else delete element.dataset.wmTone
    }
    const line = value != null && value < 0.5 ? 'hsl(0 0% ' + (38 + value * 120) + '%)' : ''
    if (element.style.getPropertyValue('--wm-glass-line') !== line)
      element.style.setProperty('--wm-glass-line', line)
  }
  function schedule() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        update()
      })
  }
  const controller = new AbortController()
  const options = { signal: controller.signal, capture: true, passive: true }
  const observer = new MutationObserver(() => {
    if (mediaPresent()) schedule()
    else update()
  })
  for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
    observer.observe(ancestor, {
      childList: true,
      attributeFilter: ['style', 'class', 'data-wm-backdrop', 'data-wm-mode'],
    })
  }
  observer.observe(element, { attributeFilter: ['data-wm-backdrop'] })
  const resize = new ResizeObserver(schedule)
  resize.observe(element)
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', schedule, options)
  window.addEventListener(
    'scroll',
    () => {
      if (mediaPresent()) schedule()
    },
    options,
  )
  window.addEventListener('resize', schedule, options)
  for (const name of ['load', 'error', 'loadeddata', 'seeked', 'timeupdate']) {
    doc.addEventListener(
      name,
      (event) => {
        if (event.target instanceof HTMLImageElement) blocked.delete(event.target)
        if (isMedia(event.target)) schedule()
      },
      options,
    )
  }
  update()
  return () => {
    controller.abort()
    observer.disconnect()
    resize.disconnect()
    cancelAnimationFrame(frame)
    delete element.dataset.wmTone
    element.style.removeProperty('--wm-glass-line')
  }
}

// A toolbar observes its backdrop once, even as individual actions mount and unmount.
const surfaces = new WeakMap<HTMLElement, { count: number; stop: () => void }>()
function attachGlass(button: HTMLButtonElement) {
  const parent = button.parentElement
  const surface = parent?.matches('[data-wm-button-group], [data-wm-pair]') ? parent : button
  const watch = surfaces.get(surface) ?? { count: 0, stop: watchGlass(surface) }
  surfaces.set(surface, watch)
  watch.count++
  return () => {
    if (--watch.count === 0) {
      watch.stop()
      surfaces.delete(surface)
    }
  }
}

function measureLabel(label: HTMLSpanElement | null) {
  const slot = label?.parentElement
  if (!label || !slot) return
  const update = () => {
    slot.style.inlineSize = label.offsetWidth + 'px'
  }
  const observer = new ResizeObserver(update)
  observer.observe(label)
  update()
  return () => {
    observer.disconnect()
    slot.style.removeProperty('inline-size')
  }
}

const hash = (
  <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M4 9h16M4 15h16M10 3 6 21M18 3l-4 18" />
  </svg>
)
const cross = (
  <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M6 6l12 12M6 18 18 6" />
  </svg>
)

export function Button({
  variant = 'default',
  size = 'md',
  shape = 'default',
  type = 'button',
  disabled,
  className,
  ref,
  tooltip,
  bordered = true,
  prefixIcon = hash,
  suffixIcon,
  suffixCollapsed,
  animateWidth,
  onRemove,
  removeLabel,
  children,
  ...props
}: ButtonProps) {
  const tipId = useId()
  const hasTip = tooltip && !disabled
  const pill = shape === 'pill'
  const glass = variant === 'glass'
  const paired = !!onRemove
  const target = useRef<HTMLButtonElement>(null)
  // Toggling the independent remove action changes the main button's parent.
  useImperativeHandle(ref, () => target.current!, [paired])
  useLayoutEffect(() => {
    if (glass && target.current) return attachGlass(target.current)
  }, [glass, paired])

  const main = (
    <button
      {...props}
      ref={target}
      data-wm-ui=""
      data-shape={shape}
      data-size={size}
      data-variant={variant}
      data-collapsed={suffixCollapsed || undefined}
      data-bordered={bordered ? undefined : 'false'}
      disabled={disabled}
      type={type}
      aria-describedby={
        hasTip ? [props['aria-describedby'], tipId].filter(Boolean).join(' ') : props['aria-describedby']
      }
      className={className ? `${styles.button} ${className}` : styles.button}
    >
      {pill && prefixIcon && (
        <span className={styles.prefix} aria-hidden="true">
          {prefixIcon}
        </span>
      )}
      {pill ? (
        <span className={styles.label}>
          <span ref={animateWidth ? measureLabel : undefined}>{children}</span>
        </span>
      ) : (
        children
      )}
      {pill && !onRemove && suffixIcon && (
        <span
          className={styles.suffix}
          inert={suffixCollapsed}
          aria-hidden="true"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
        >
          {suffixIcon}
        </span>
      )}
      {hasTip && (
        <span ref={connectTooltip} popover="manual" role="tooltip" id={tipId} className={styles.tip}>
          {tooltip}
        </span>
      )}
    </button>
  )
  if (!onRemove) return main

  return (
    <span
      className={styles.pair}
      data-wm-pair=""
      data-wm-ui=""
      data-variant={variant}
      data-collapsed={suffixCollapsed || undefined}
      data-bordered={bordered ? undefined : 'false'}
    >
      {main}
      <button
        type="button"
        disabled={disabled || suffixCollapsed}
        className={styles.remove}
        aria-hidden={suffixCollapsed}
        aria-label={removeLabel}
        onClick={(e) => {
          e.stopPropagation()
          onRemove(e)
        }}
      >
        <span aria-hidden="true">{suffixIcon ?? cross}</span>
      </button>
    </span>
  )
}
