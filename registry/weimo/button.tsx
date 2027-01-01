import { watchGlass } from './_internal/glass'
import {
  useCallback,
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
  // Keep the DOM ref live while a sibling restores focus in its layout effect.
  const glassRef = useCallback(
    (button: HTMLButtonElement | null) => {
      if (!button) return
      const detach = attachGlass(button)
      if (typeof ref === 'function') {
        const cleanup = ref(button)
        return () => {
          detach()
          if (typeof cleanup === 'function') cleanup()
          else ref(null)
        }
      }
      if (ref) ref.current = button
      return () => {
        detach()
        if (ref) ref.current = null
      }
    },
    [ref],
  )

  const main = (
    <button
      {...props}
      ref={glass ? glassRef : ref}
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
