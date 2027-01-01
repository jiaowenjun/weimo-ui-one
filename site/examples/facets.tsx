import { useState } from 'react'
import { TagTree } from '../../registry/weimo/tree'

const facets = [
  {
    tag: 'book',
    label: '图书',
    children: [
      { tag: 'book/year/2020/fiction', label: '小说', itemCount: 12 },
      { tag: 'book/poetry', label: '诗歌', itemCount: 5 },
    ],
  },
  {
    tag: 'movie',
    label: '电影',
    children: [
      { tag: 'movie/fiction', label: '剧情', itemCount: 16 },
      { tag: 'movie/history', label: '历史', itemCount: 0 },
    ],
  },
]

export default function Example() {
  const [filter, setFilter] = useState<string | null>(null)
  return (
    <div>
      <TagTree
        label="作品分类"
        nodes={facets}
        defaultExpandedTags={['book']}
        selectedTag={filter}
        onSelect={(value) => setFilter(filter === value ? null : value)}
      />
      <p>
        筛选条件　<output>{filter ?? '全部作品'}</output>
      </p>
    </div>
  )
}
