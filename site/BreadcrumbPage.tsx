import { sitePath } from './paths'
import type { TagBreadcrumbProps } from '../registry/weimo/breadcrumb'
import { Api } from './Api'
import { Examples } from './Examples'
import { TagCard, TagPreview } from './TagPreview'
import Path from './examples/path'
import path from './examples/path.tsx?raw'
import Levels from './examples/levels'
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
                同时安装<a href={sitePath('/components/tree/')}>标签树</a>
                ，点击面包屑即可同步树的选中项。
              </>
            ),
          },
        ]}
      />
      <Api<TagBreadcrumbProps>
        name="TagBreadcrumb"
        types={['TagBreadcrumbProps']}
        rows={[
          [
            ['tag', 'items'],
            '必填其一。tag 按 / 分层，去除两端空格并忽略空段。也可传由 { tag, label } 组成的 items 数组，每项的 tag 应唯一。无层级时不渲染。',
          ],
          [['label'], '导航的可访问名称，默认“标签路径”。'],
          [
            ['onSelect'],
            '点击上级或菜单项时收到该层的完整 tag。当前层只展示。宿主更新路径或同步标签树选中项。',
          ],
          [['maxVisible'], '默认 4，向下取整且至少 2。超出时将中间层收进菜单。'],
          [['prefix', 'separator'], '前缀默认为 #，层级分隔符默认为 /，可传自定义节点。'],
          [['portalContainer'], '指定菜单挂载元素以继承局部主题。传 null 时暂时禁用收纳菜单。'],
        ]}
      />
    </>
  )
}
