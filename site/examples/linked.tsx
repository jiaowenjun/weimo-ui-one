import { useState, type ReactNode } from 'react'
import { TagTree, type TagNode } from '../../registry/weimo/tree'
import { TagBreadcrumb } from '../../registry/weimo/breadcrumb'

export const initialTag = '写作'
const nodes = noteTags()

export default function Example() {
  const [tag, setTag] = useState(initialTag)
  return (
    <div>
      <TagBreadcrumb tag={tag} onSelect={setTag} />
      <TagTree
        label="标签导航"
        nodes={nodes}
        defaultExpandedTags={[initialTag]}
        selectedTag={tag}
        onSelect={setTag}
      />
    </div>
  )
}

// 沿用 weimo-ui-tagtree 的演示数据。图标可省略。
export function noteTags(folder?: ReactNode, calendar?: ReactNode): TagNode[] {
  return [
    {
      tag: '写作',
      icon: folder,
      itemCount: 42,
      children: [
        {
          tag: '写作/日记',
          icon: calendar,
          itemCount: 30,
          children: [
            { tag: '写作/日记/晨间', itemCount: 18 },
            { tag: '写作/日记/夜读', itemCount: 12 },
          ],
        },
        { tag: '写作/灵感', itemCount: 12, children: [{ tag: '写作/灵感/碎片', itemCount: 12 }] },
      ],
    },
    {
      tag: '研究',
      itemCount: 7,
      children: [
        {
          tag: '研究/论文',
          itemCount: 5,
          children: [
            { tag: '研究/论文/已发表', itemCount: 2 },
            { tag: '研究/论文/草稿', itemCount: 3 },
          ],
        },
        { tag: '研究/摘录', itemCount: 2 },
      ],
    },
    { tag: '归档', children: [{ tag: '归档/2025' }, { tag: '归档/2024' }] },
  ]
}
