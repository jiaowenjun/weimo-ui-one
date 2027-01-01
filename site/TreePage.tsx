import { Examples } from './Examples'
import { TagCard, TagPreview } from './TagPreview'
import { Example as Facets } from './examples/facets'
import facets from './examples/facets.tsx?raw'
import { Example as Notes } from './examples/notes'
import notes from './examples/notes.tsx?raw'
import linked from './examples/linked.tsx?raw'

export default function TreePage() {
  return (
    <>
      <TagPreview />
      <TagCard title="分面筛选" hint="tree" Demo={Facets} />
      <Examples
        samples={[
          { name: '分面筛选', source: facets, note: '再次选择同一分类可清空筛选。箭头只控制展开。' },
          {
            name: '笔记标签',
            source: notes,
            Demo: Notes,
            note: '在行末菜单中重命名或删除标签。选中标签的上级会保持展开。',
          },
          {
            name: '路径联动',
            source: linked,
            note: (
              <>
                同时安装<a href="/components/breadcrumb/">标签面包屑</a>，用当前标签同步路径。
              </>
            ),
          },
        ]}
      >
        <p>
          每个 tag 在树中唯一，层级由 children 指定。传入 selectedTag 或 expandedTags
          时，以应用回传的值为准。
        </p>
      </Examples>
    </>
  )
}
