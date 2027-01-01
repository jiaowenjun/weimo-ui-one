import { Examples } from './Examples'
import { TagCard, TagPreview } from './TagPreview'
import { Example as Path } from './examples/path'
import path from './examples/path.tsx?raw'
import { Example as Levels } from './examples/levels'
import levels from './examples/levels.tsx?raw'
import linked from './examples/linked.tsx?raw'

export default function BreadcrumbPage() {
  return (
    <>
      <TagCard title="标签路径" hint="breadcrumb" Demo={Path} />
      <TagCard title="自定义层级" hint="items" Demo={Levels} />
      <TagPreview />
      <Examples
        samples={[
          {
            name: '标签路径',
            source: path,
            note: '点击上级返回，省略号可展开中间层级。maxVisible 控制显示层数。',
          },
          {
            name: '自定义层级',
            source: levels,
            note: '实际层级与斜杠分段不一致时，用 items 指定各级的名称和完整值。',
          },
          {
            name: '路径联动',
            source: linked,
            note: (
              <>
                同时安装<a href="/components/tree/">标签树</a>，点击面包屑即可同步树的选中项。
              </>
            ),
          },
        ]}
      />
    </>
  )
}
