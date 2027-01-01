import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ancestors, indexTags, treeState, type TagNode } from './_internal/tree-state'
import type { ExtraAction } from './_internal/tag-actions'
import './_internal/theme.css'
import styles from './tree.module.css'

export type { TagNode }
export type TagTreeProps = {
  label: string
  nodes: readonly TagNode[]
  emptyLabel?: ReactNode
  defaultIcon?: ReactNode
  accordion?: boolean
  selectedTag?: string | null
  defaultSelectedTag?: string
  onSelect?: (tag: string, node: TagNode) => void
  expandedTags?: readonly string[]
  defaultExpandedTags?: readonly string[]
  onExpandedTagsChange?: (tags: readonly string[]) => void
  portalContainer?: HTMLElement | null
  onMenuAction?: (action: 'rename' | 'delete', tag: string) => void
  extraActions?: (node: TagNode) => readonly ExtraAction[]
}

type Actions = typeof import('./_internal/tag-actions').TagActions
function useActions(needed: boolean) {
  const [actions, setActions] = useState<Actions | 'failed' | null>(null)
  useEffect(() => {
    if (!needed || actions) return
    let live = true
    import('./_internal/tag-actions').then(
      ({ TagActions }) => {
        if (live) setActions(() => TagActions)
      },
      () => {
        if (live) setActions('failed')
      },
    )
    return () => {
      live = false
    }
  }, [needed, actions])
  return actions
}

// Only exiting branches need to retain their DOM. Keyboard access ends immediately.
function Branch({ open, children }: { open: boolean; children: () => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(open)
  useLayoutEffect(() => {
    if (open) {
      setMounted(true)
      return
    }
    if (!mounted) return
    let live = true
    const motion = ref.current!.getAnimations()
    Promise.allSettled(motion.map((a) => a.finished)).then(() => {
      if (live) setMounted(false)
    })
    return () => {
      live = false
    }
  }, [open, mounted])
  return (
    <div ref={ref} className={styles.branch} inert={!open} aria-hidden={!open}>
      <div>{(open || mounted) && children()}</div>
    </div>
  )
}

type FocusedRow = {
  tag: string
  target: Element
  index: ReturnType<typeof indexTags>
  order: readonly string[]
}

// A menu can remove its own row. Prefer a surviving parent before moving to a neighbour.
function useRowFocus(index: ReturnType<typeof indexTags>, visible: readonly string[]) {
  const root = useRef<HTMLDivElement>(null)
  const focused = useRef<FocusedRow | null>(null)

  useLayoutEffect(() => {
    const last = focused.current
    if (!last || (last.target.isConnected && !last.target.closest('[inert]'))) return
    focused.current = null
    const container = root.current!
    const active = container.ownerDocument.activeElement
    if (
      active &&
      active !== container.ownerDocument.body &&
      active !== last.target &&
      !active.closest('[inert]')
    )
      return
    const previous = last.order.indexOf(last.tag)
    const candidates = [
      last.tag,
      ...ancestors(last.index, last.tag),
      ...last.order.slice(previous + 1),
      ...last.order.slice(0, previous).reverse(),
    ]
    const current = new Set(visible)
    const next = candidates.find((tag) => current.has(tag)) ?? visible[0]
    const row = Array.from(container.querySelectorAll<HTMLButtonElement>('button[data-tag]')).find(
      (el) => el.dataset.tag === next,
    )
    const target = row ?? container
    target.focus()
  })

  function remember(tag: string, target: Element) {
    focused.current = { tag, target, index, order: visible }
  }
  return { root, remember }
}

export function TagTree({
  label,
  nodes,
  emptyLabel = '暂无标签',
  defaultIcon,
  accordion,
  selectedTag,
  defaultSelectedTag,
  onSelect,
  expandedTags,
  defaultExpandedTags,
  onExpandedTagsChange,
  onMenuAction,
  extraActions,
  portalContainer,
}: TagTreeProps) {
  const [localTag, setLocalTag] = useState(defaultSelectedTag ?? null)
  const [localExpanded, setLocalExpanded] = useState(defaultExpandedTags ?? [])
  const selected = selectedTag === undefined ? localTag : selectedTag
  const index = useMemo(() => indexTags(nodes), [nodes])
  const state = treeState(index, selected, expandedTags ?? localExpanded, accordion)
  const visible: string[] = []
  const actions = new Map<string, readonly ExtraAction[]>()
  function collect(level: readonly TagNode[]) {
    for (const node of level) {
      visible.push(node.tag)
      if (node.menuEnabled !== false) {
        const extra = extraActions?.(node) ?? []
        if (onMenuAction || extra.length) actions.set(node.tag, extra)
      }
      if (node.children && state.isOpen(node.tag)) collect(node.children)
    }
  }
  collect(nodes)
  const Menu = useActions(actions.size > 0 && portalContainer !== null)
  const { root, remember } = useRowFocus(index, visible)

  function activate(node: TagNode, action: 'toggle' | 'select') {
    const next = state.request(node, action)
    if (next) {
      if (expandedTags === undefined) setLocalExpanded(next)
      onExpandedTagsChange?.(next)
    }
    if (action === 'select') {
      if (selectedTag === undefined) setLocalTag(node.tag)
      onSelect?.(node.tag, node)
    }
  }

  function list(level: readonly TagNode[], nameOfList: string, depth = 0): ReactNode {
    return (
      <ul className={styles.list} aria-label={nameOfList} role="list" data-depth={Math.min(depth, 7)}>
        {level.map((node) => {
          const { tag, itemCount, children } = node
          const name = node.label || tag.split('/').pop() || tag
          const expanded = state.isOpen(tag)
          const held = state.held.has(tag)
          const extra = actions.get(tag)
          const menuName = name + ' 更多操作'
          return (
            <li key={tag}>
              <div
                className={styles.row}
                data-selected={selected === tag || undefined}
                onFocusCapture={(event) => remember(tag, event.target)}
              >
                <button
                  type="button"
                  className={styles.select}
                  data-tag={tag}
                  aria-current={selected === tag ? 'true' : undefined}
                  onClick={() => activate(node, 'select')}
                >
                  <span aria-hidden="true" className={styles.icon}>
                    {node.icon ?? defaultIcon ?? (
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                      >
                        <path d="M6 2 4 14M12 2l-2 12M2 6h12M2 10h12" />
                      </svg>
                    )}
                  </span>
                  <span className={styles.text}>{name}</span>
                  {itemCount != null && <span className={styles.count}>{itemCount}</span>}
                </button>
                {children?.length ? (
                  <button
                    type="button"
                    className={styles.tool}
                    aria-expanded={expanded}
                    aria-label={(expanded ? '收起 ' : '展开 ') + name}
                    aria-disabled={held || undefined}
                    aria-description={held ? '包含当前标签，无法收起' : undefined}
                    title={held ? '包含当前标签，无法收起' : undefined}
                    onClick={() => activate(node, 'toggle')}
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                      <path
                        d="m6 4 4 4-4 4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                ) : (
                  <span className={styles.spacer} aria-hidden="true" />
                )}
                {extra &&
                  (typeof Menu === 'function' && portalContainer !== null ? (
                    <Menu
                      label={menuName}
                      tag={tag}
                      extra={extra}
                      onAction={onMenuAction}
                      container={portalContainer}
                    />
                  ) : (
                    <button disabled type="button" aria-label={menuName} className={styles.tool}>
                      ⋯
                    </button>
                  ))}
              </div>
              {!!children?.length && (
                <Branch open={expanded}>{() => list(children, name, depth + 1)}</Branch>
              )}
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div ref={root} role="group" aria-label={label} tabIndex={-1} data-wm-ui="" className={styles.tree}>
      {nodes.length ? (
        list(nodes, label)
      ) : (
        <div role="note" className={styles.empty}>
          {emptyLabel}
        </div>
      )}
      {actions.size > 0 && Menu === 'failed' && (
        <p role="status" className={styles.error}>
          操作菜单加载失败。仍可浏览标签，请在网络恢复后手动刷新页面。
        </p>
      )}
    </div>
  )
}
