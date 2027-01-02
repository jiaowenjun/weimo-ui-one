import { sitePath } from './paths'
import type { TagTreeProps } from '../registry/weimo/tree'
import { Api } from './Api'
import { Examples } from './Examples'
import { TagCard, TagPreview } from './TagPreview'
import Facets from './examples/facets'
import facets from './examples/facets.tsx?raw'
import Notes from './examples/notes'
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
                同时安装<a href={sitePath('/components/breadcrumb/')}>标签面包屑</a>
                ，用当前标签同步路径。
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
      <Api<TagTreeProps>
        name="TagTree"
        types={['TagTreeProps', 'TagNode']}
        rows={[
          [
            ['label', 'nodes'],
            '必填导航名称和 TagNode 数组。用非空、全树唯一的 tag 标识节点，重复或空白值会抛错。children 表达层级。可指定 label、icon 和 itemCount，计数为 0 也会显示。',
          ],
          [['emptyLabel', 'defaultIcon'], '空树默认显示“暂无标签”。可替换空态和节点的默认图标。'],
          [
            ['selectedTag', 'defaultSelectedTag'],
            '受控选中传完整 tag，传 null 清空。省略时由组件管理，初值取 defaultSelectedTag。',
          ],
          [['onSelect'], '选择时收到 (tag, node)。受控时由宿主更新选中值。'],
          [
            ['expandedTags', 'defaultExpandedTags'],
            '受控展开传 tag 数组。非受控时可指定初始展开项。当前选中项的祖先保持展开。',
          ],
          [
            ['onExpandedTagsChange', 'accordion'],
            '回调收到建议的展开列表，受控时等宿主回写。默认启用手风琴，传 false 允许多个同级分支展开。',
          ],
          [
            ['onMenuAction', 'extraActions'],
            '内置回调收到 (rename 或 delete, tag)。可按节点返回带 key、label、onAction(tag) 的额外操作。节点 menuEnabled 为 false 时不提供菜单。',
          ],
          [
            ['portalContainer'],
            '指定菜单挂载元素以继承局部主题。省略时使用默认挂载点，传 null 时等待容器就绪。',
          ],
        ]}
      />
    </>
  )
}
