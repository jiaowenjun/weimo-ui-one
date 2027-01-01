import { TagTree, type TagTreeProps, type TagNode } from '../../registry/weimo/tree'
import { TagBreadcrumb } from '../../registry/weimo/breadcrumb'
// @ts-expect-error 行组件没有公开导出
import type { TagTreeRow } from '../../registry/weimo/tree'

const nodes: readonly TagNode[] = [{ tag: '文艺/日记', itemCount: 0 }]
const props: TagTreeProps = { nodes, label: '笔记标签', selectedTag: null }
TagTree(props)
// @ts-expect-error 标签树必须有名称
TagTree({ nodes })
// @ts-expect-error 节点必须有真实标签
TagTree({ label: '笔记', nodes: [{ label: '日记' }] })
// @ts-expect-error 使用一个来源构造路径
TagBreadcrumb({ tag: '文艺/日记', items: [] })
type TreeExports = keyof typeof import('../../registry/weimo/tree')
export const entry: Record<TreeExports, true> = { TagTree: true }
