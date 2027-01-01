import { useState } from 'react'
import { TagTree, type TagNode, type TagTreeProps } from '../../registry/weimo/tree'
import { noteTags, expansionCases } from './tag-scenarios'

export function Example() {
  const mode = location.search.slice(1)
  const [nodes, setNodes] = useState<readonly TagNode[]>(noteTags)
  const [history, setHistory] = useState<unknown[]>([])
  const [tag, setTag] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<readonly string[]>([])
  const [manage, setManage] = useState(['menu', 'waiting'].includes(mode))
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  const record = (value: unknown) => setHistory((old) => [...old, value])
  const control =
    mode === 'controlled' || mode === 'held'
      ? expansionCases[mode].input
      : mode === 'confirm'
        ? { selectedTag: tag, expandedTags: expanded }
        : {}
  const menus: Partial<TagTreeProps> = manage
    ? {
        onMenuAction(action, value) {
          record([action, value])
          if (action === 'delete') setNodes(nodes.filter((n) => n.tag !== value))
        },
        portalContainer: mode === 'waiting' ? null : host,
      }
    : {}
  return (
    <div data-wm-brand="blue" data-wm-mode="light" id="scope" style={{ maxWidth: 320 }}>
      <TagTree
        label="笔记"
        nodes={nodes}
        {...control}
        {...menus}
        onSelect={(value, node) => {
          record(['select', value, node.tag])
          setTag(value)
        }}
        onExpandedTagsChange={(next) => {
          record(['expand', next])
          setExpanded(next)
        }}
        extraActions={(node) =>
          mode === 'custom' && node.tag !== '阅读'
            ? [{ key: 'copy', label: '复制路径', onAction: (value) => record(['copy', value]) }]
            : []
        }
      />
      <div id="portal" ref={setHost} />
      <button onClick={() => setManage(!manage)}>权限</button>
      <button onClick={() => setNodes(nodes.length ? [] : noteTags)}>替换</button>
      <button onClick={() => setTag(null)}>清空</button>
      <button onClick={() => setExpanded([])}>折叠</button>
      <output id="trace">{JSON.stringify(history)}</output>
    </div>
  )
}
