import { useState, type ReactNode } from 'react'
import { TagTree, type TagNode } from '../../registry/weimo/tree'

const notes: readonly TagNode[] = [
  {
    tag: '写作',
    children: [
      { tag: '写作/日记', itemCount: 0 },
      { tag: '写作/随笔', itemCount: 6 },
    ],
  },
  { tag: '阅读', children: [{ tag: '阅读/日记', itemCount: 3 }] },
  { tag: '未标签', menuEnabled: false, itemCount: 1 },
]

export default function Example({
  initialNodes = notes,
  initialTag = '写作/日记',
  initialExpanded = [],
  renderPath,
}: {
  initialNodes?: readonly TagNode[]
  initialTag?: string
  initialExpanded?: readonly string[]
  renderPath?: (tag: string, select: (tag: string) => void) => ReactNode
} = {}) {
  const [nodes, setNodes] = useState(initialNodes)
  const [selected, setSelected] = useState<string | null>(initialTag)
  const [expanded, setExpanded] = useState(initialExpanded)
  const [editing, setEditing] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  function change(path: string, replacement: string | null) {
    function remap(tag: string) {
      if (tag !== path && !tag.startsWith(path + '/')) return tag
      return replacement === null ? null : replacement + tag.slice(path.length)
    }
    function update(level: readonly TagNode[]): TagNode[] {
      return level.flatMap((node) => {
        const tag = remap(node.tag)
        if (!tag) return []
        return [{ ...node, tag, ...(node.children && { children: update(node.children) }) }]
      })
    }
    setNodes(update(nodes))
    setSelected(selected && remap(selected))
    setExpanded(expanded.flatMap((tag) => remap(tag) ?? []))
    setEditing(null)
    setMessage(replacement ? '已重命名为 ' + replacement : '已删除 ' + path)
  }

  return (
    <>
      {renderPath?.(selected ?? '', setSelected)}
      <div>
        <TagTree
          label={renderPath ? '标签导航' : '笔记标签'}
          nodes={nodes}
          selectedTag={selected}
          onSelect={setSelected}
          expandedTags={expanded}
          onExpandedTagsChange={setExpanded}
          extraActions={() =>
            renderPath
              ? []
              : [{ key: 'path', label: '查看路径', onAction: (tag) => setMessage('完整路径　' + tag) }]
          }
          onMenuAction={(action, tag) => {
            if (action === 'delete') change(tag, null)
            else {
              setMessage('')
              setEditing(tag)
            }
          }}
        />
        {editing && (
          <form
            key={editing}
            onSubmit={(event) => {
              event.preventDefault()
              const value = String(new FormData(event.currentTarget).get('name')).trim()
              const tag = editing.slice(0, editing.lastIndexOf('/') + 1) + value
              function contains(level: readonly TagNode[]): boolean {
                return level.some(
                  (node) => node.tag === tag || (node.children && contains(node.children)),
                )
              }
              if (!value || value.includes('/') || (tag !== editing && contains(nodes))) {
                setMessage('请输入不含斜杠且同级唯一的名称')
                return
              }
              change(editing, tag)
            }}
          >
            <input aria-label="标签名称" required name="name" defaultValue={editing.split('/').pop()} />
            <button type="submit">保存</button>
            <button
              type="button"
              onClick={() => {
                setEditing(null)
                setMessage('')
              }}
            >
              取消
            </button>
          </form>
        )}
        {!renderPath && (
          <p>
            当前标签　<output>{selected ?? '未选择'}</output>
          </p>
        )}
        {message && <p role="status">{message}</p>}
        {renderPath && nodes !== initialNodes && (
          <button
            type="button"
            onClick={() => {
              setNodes(initialNodes)
              setSelected(initialTag)
              setExpanded(initialExpanded)
              setMessage('')
              setEditing(null)
            }}
          >
            恢复标签
          </button>
        )}
      </div>
    </>
  )
}
