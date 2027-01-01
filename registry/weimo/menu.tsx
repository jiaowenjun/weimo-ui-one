import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react'
import * as Dropdown from '@radix-ui/react-dropdown-menu'
import './_internal/theme.css'
import styles from './menu.module.css'

/* Adapted from weimo-ui-core 0.4.0 · composites/menu (ActionMenu).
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
type Action = {
  key: string
  label: ReactNode
  icon?: ReactNode
  shortcut?: ReactNode
  inset?: boolean
  variant?: 'default' | 'destructive'
  disabled?: boolean
  textValue?: string
  closeOnClick?: boolean
}

export type MenuItem =
  | (Action & { type?: 'item'; onSelect?: (event: Event) => void })
  | (Action & { type: 'link'; href: string; target?: string; rel?: string })
  | (Action & {
      type: 'checkbox'
      checked?: boolean
      defaultChecked?: boolean
      onCheckedChange?: (checked: boolean) => void
    })
  | (Action & { type: 'radio'; value: string })
  | (Action & { type: 'sub'; items: readonly MenuItem[] })
  | { type: 'separator'; key: string }
  | { type: 'group'; key: string; label?: ReactNode; items: readonly MenuItem[] }

export type MenuProps = {
  ariaLabel: string
  items: readonly MenuItem[]
  trigger?: ReactElement
  triggerIcon?: ReactNode
  disabled?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  radioGroupProps?: { value?: string; defaultValue?: string; onValueChange?: (value: string) => void }
  align?: 'start' | 'center' | 'end'
  side?: 'left' | 'right' | 'top' | 'bottom'
  sideOffset?: number
  dir?: 'ltr' | 'rtl'
  portalContainer?: HTMLElement | null
  className?: string
}

// shadcn 4.24 can remove inline asChild attributes when installing into a
// Base UI host. Preserve Radix composition for native links and custom triggers.
const slot = { asChild: true }

function glyph(shape: ReactNode) {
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
      {shape}
    </svg>
  )
}

const dots = glyph(
  <>
    {[5, 12, 19].map((cx) => (
      <circle key={cx} cx={cx} cy="12" r="1" />
    ))}
  </>,
)
const check = glyph(<path d="M20 6 9 17l-5-5" />)
const circle = glyph(<circle cx="12" cy="12" r="10" />)
const chevron = glyph(<path d="m9 18 6-6-6-6" />)

// Read the layer behind the floating panel, not its trigger. Prefer an opaque
// fallback over an uncertain foreground on images or a transparent portal.
function observeBackdrop(panel: HTMLDivElement) {
  let frame = 0
  const doc = panel.ownerDocument
  const update = () => {
    frame = 0
    const { x, y, width, height } = panel.getBoundingClientRect()
    const center = doc.elementsFromPoint(x + width / 2, y + height / 2)
    let tone: string | undefined
    let line = ''
    const scope = panel.closest('[data-wm-mode]')
    for (const node of center) {
      if (node.closest('[role="menu"]')) continue
      if (scope && !scope.contains(node)) break
      const style = getComputedStyle(node)
      if (style.backgroundImage !== 'none' || node.matches('img,video,canvas')) {
        tone = 'opaque'
        break
      }
      const rgb = style.backgroundColor.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
      if (!rgb) continue
      const linear = (i: number) => {
        const c = Number(rgb[i]) / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      }
      const light = 0.2126 * linear(1) + 0.7152 * linear(2) + 0.0722 * linear(3)
      tone = light < 0.5 ? 'dark' : 'light'
      if (tone === 'dark') line = 'hsl(0 0% ' + (38 + light * 120).toFixed(1) + '%)'
      break
    }
    if (tone) panel.dataset.wmTone = tone
    else delete panel.dataset.wmTone
    if (panel.style.getPropertyValue('--wm-menu-line') !== line)
      panel.style.setProperty('--wm-menu-line', line)
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update)
  }
  const observer = new MutationObserver(schedule)
  for (let n = panel.parentElement; n; n = n.parentElement)
    observer.observe(n, { attributeFilter: ['style', 'class', 'data-wm-mode'] })
  const resize = new ResizeObserver(schedule)
  resize.observe(panel)
  doc.addEventListener('scroll', schedule, true)
  schedule()
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    resize.disconnect()
    doc.removeEventListener('scroll', schedule, true)
  }
}

function face(item: Action) {
  return (
    <>
      {item.icon}
      {item.label}
      {item.shortcut != null && (
        <span className={styles.shortcut} aria-hidden="true">
          {item.shortcut}
        </span>
      )}
    </>
  )
}

function row(item: Action) {
  return {
    className: styles.item,
    'data-inset': item.inset || undefined,
    'data-destructive': item.variant === 'destructive' || undefined,
    disabled: !!item.disabled,
    ...(item.textValue !== undefined ? { textValue: item.textValue } : {}),
  }
}

const DismissParent = createContext<(() => boolean) | null>(null)

function Submenu({
  item,
  children,
  container,
}: {
  item: Action
  children: ReactNode
  container: HTMLElement | undefined
}) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLDivElement>(null)
  const dismissParent = useContext(DismissParent)
  function dismiss(): boolean {
    // Radix still sends Escape to the top layer during its exit animation.
    // Skip closing panels and let Radix close the root when none remain.
    if (!open) return dismissParent?.() ?? false
    setOpen(false)
    trigger.current?.focus()
    return true
  }
  const [offset, setOffset] = useState({ align: -5, side: 0 })
  const popup = useCallback((panel: HTMLDivElement | null) => {
    const anchor = trigger.current
    if (!anchor || !panel) return
    // Radix flips horizontally. Core also moves below the row when neither
    // side can fit the submenu. Recheck when the host or viewport resizes.
    const place = () => {
      const box = anchor.getBoundingClientRect()
      const below = Math.max(box.left, innerWidth - box.right) < panel.offsetWidth + 12
      setOffset(
        below ? { align: anchor.offsetHeight, side: -anchor.offsetWidth } : { align: -5, side: 0 },
      )
    }
    place()
    const resize = new ResizeObserver(place)
    resize.observe(anchor)
    resize.observe(panel)
    window.addEventListener('resize', place)
    const dispose = observeBackdrop(panel)
    return () => {
      resize.disconnect()
      window.removeEventListener('resize', place)
      dispose()
    }
  }, [])
  return (
    <Dropdown.Sub open={open} onOpenChange={setOpen}>
      <Dropdown.SubTrigger ref={trigger} {...row(item)} data-sub="">
        <span className={styles.content}>{face(item)}</span>
        <span className={styles.chevron}>{chevron}</span>
      </Dropdown.SubTrigger>
      <Dropdown.Portal container={container}>
        <Dropdown.SubContent
          ref={popup}
          data-wm-ui=""
          className={styles.popup}
          alignOffset={offset.align}
          sideOffset={offset.side}
          collisionPadding={12}
          loop
          onEscapeKeyDown={(event) => {
            event.stopPropagation()
            if (dismiss()) event.preventDefault()
          }}
        >
          <DismissParent.Provider value={dismiss}>{children}</DismissParent.Provider>
        </Dropdown.SubContent>
      </Dropdown.Portal>
    </Dropdown.Sub>
  )
}

export function Menu({
  ariaLabel,
  items,
  trigger,
  triggerIcon,
  disabled,
  open,
  defaultOpen = false,
  onOpenChange,
  radioGroupProps: radio,
  align = 'end',
  side = 'bottom',
  sideOffset = 6,
  dir = 'ltr',
  portalContainer,
  className,
}: MenuProps) {
  const [checks, setChecks] = useState(() => new Map<string, boolean>())
  const [choice, choose] = useState(radio?.defaultValue ?? '')
  const [expanded, setExpanded] = useState(defaultOpen)
  function render(list: readonly MenuItem[]): ReactNode[] {
    const nodes: ReactNode[] = []
    for (let i = 0; i < list.length; i++) {
      const item = list[i]!
      const { key } = item
      if (item.type === 'separator') {
        nodes.push(<Dropdown.Separator key={key} className={styles.rule} />)
      } else if (item.type === 'group') {
        nodes.push(
          <Dropdown.Group key={key} className={styles.group}>
            {item.label != null && (
              <Dropdown.Label className={styles.label}>{item.label}</Dropdown.Label>
            )}
            {render(item.items)}
          </Dropdown.Group>,
        )
      } else if (item.type === 'sub') {
        nodes.push(
          <Submenu key={key} item={item} container={portalContainer ?? undefined}>
            {render(item.items)}
          </Submenu>,
        )
      } else if (item.type === 'radio') {
        const options: ReactNode[] = []
        for (let j = i; j < list.length; j++) {
          const option = list[j]!
          if (option.type !== 'radio') break
          i = j
          options.push(
            <Dropdown.RadioItem
              key={option.key}
              {...row(option)}
              value={option.value}
              onSelect={(event) => {
                if (!option.closeOnClick) event.preventDefault()
              }}
            >
              <span className={styles.indicator}>
                <Dropdown.ItemIndicator>{circle}</Dropdown.ItemIndicator>
              </span>
              <span className={styles.content}>{face(option)}</span>
            </Dropdown.RadioItem>,
          )
        }
        nodes.push(
          <Dropdown.RadioGroup
            key={key}
            className={styles.group}
            value={radio?.value ?? choice}
            onValueChange={(value) => {
              if (radio?.value === undefined) choose(value)
              radio?.onValueChange?.(value)
            }}
          >
            {options}
          </Dropdown.RadioGroup>,
        )
      } else if (item.type === 'checkbox') {
        nodes.push(
          <Dropdown.CheckboxItem
            key={key}
            {...row(item)}
            checked={item.checked ?? checks.get(key) ?? item.defaultChecked ?? false}
            onSelect={(event) => {
              if (!item.closeOnClick) event.preventDefault()
            }}
            onCheckedChange={(value) => {
              if (item.checked === undefined) setChecks((prev) => new Map(prev).set(key, value))
              item.onCheckedChange?.(value)
            }}
          >
            <span className={styles.indicator}>
              <Dropdown.ItemIndicator>{check}</Dropdown.ItemIndicator>
            </span>
            <span className={styles.content}>{face(item)}</span>
          </Dropdown.CheckboxItem>,
        )
      } else {
        const link = item.type === 'link'
        nodes.push(
          <Dropdown.Item
            key={key}
            {...row(item)}
            {...(link && slot)}
            onSelect={(event) => {
              if (item.closeOnClick === false) event.preventDefault()
              if (!link) item.onSelect?.(event)
            }}
          >
            {link ? (
              <a href={item.disabled ? undefined : item.href} target={item.target} rel={item.rel}>
                {face(item)}
              </a>
            ) : (
              face(item)
            )}
          </Dropdown.Item>,
        )
      }
    }
    return nodes
  }
  const ready = portalContainer !== null
  return (
    <Dropdown.Root
      modal={false}
      dir={dir}
      open={ready && (open ?? expanded)}
      onOpenChange={(next) => {
        if (open === undefined) setExpanded(next)
        onOpenChange?.(next)
      }}
    >
      <Dropdown.Trigger
        {...(trigger && slot)}
        data-wm-ui=""
        aria-label={ariaLabel}
        data-popup-open={ready && (open ?? expanded) ? '' : undefined}
        disabled={!ready || disabled || items.length === 0}
        className={trigger ? undefined : styles.trigger}
      >
        {trigger ?? triggerIcon ?? dots}
      </Dropdown.Trigger>
      {ready && (
        <Dropdown.Portal container={portalContainer}>
          <Dropdown.Content
            ref={observeBackdrop}
            data-wm-ui=""
            loop
            className={[styles.popup, className].filter(Boolean).join(' ')}
            style={{ '--wm-menu-offset': sideOffset + 'px' } as CSSProperties}
            side={side}
            align={align}
            sideOffset={sideOffset}
            collisionPadding={12}
            onEscapeKeyDown={(event) => event.stopPropagation()}
          >
            {render(items)}
          </Dropdown.Content>
        </Dropdown.Portal>
      )}
    </Dropdown.Root>
  )
}
