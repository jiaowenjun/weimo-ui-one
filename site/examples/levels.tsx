import { useState } from 'react'
import { TagBreadcrumb } from '../../registry/weimo/breadcrumb'

const items = [
  { tag: 'book', label: '图书' },
  { tag: 'book/year/2020/fiction', label: '小说' },
]

export default function Example() {
  const [tag, setTag] = useState('book/year/2020/fiction')
  const end = items.findIndex((item) => item.tag === tag)
  return (
    <div>
      <TagBreadcrumb
        label="图书分类路径"
        items={items.slice(0, end + 1)}
        prefix={null}
        separator="›"
        onSelect={setTag}
      />
      <p>
        分类值　<output>{tag}</output>
      </p>
    </div>
  )
}
