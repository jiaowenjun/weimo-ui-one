import { useState } from 'react'
import { Archive, Copy, Edit3, Ellipsis, Trash2 } from 'lucide-react'
import { Button } from '../registry/weimo/button'
import { Menu } from '../registry/weimo/menu'
import { Examples } from './Examples'
import { Example } from './examples/menu'
import source from './examples/menu.tsx?raw'

export default function MenuPage() {
  const [action, setAction] = useState('')
  return (
    <>
      <section className="surface preview" aria-label="操作菜单">
        <div className="row">
          <h2>
            操作菜单 <code>menu</code>
          </h2>
          <output>{action}</output>
        </div>
        <div className="canvas">
          <Menu
            ariaLabel="更多操作"
            trigger={
              <Button aria-label="更多操作" shape="icon" size="sm">
                <Ellipsis />
              </Button>
            }
            radioGroupProps={{ defaultValue: 'newest' }}
            items={[
              {
                key: 'edit',
                icon: <Edit3 />,
                label: '编辑',
                shortcut: '⌘E',
                onSelect: () => setAction('编辑'),
              },
              { key: 'copy', icon: <Copy />, label: '复制', onSelect: () => setAction('复制') },
              {
                key: 'more',
                type: 'sub',
                icon: <Archive />,
                label: '更多',
                items: [
                  { key: 'archive', inset: true, label: '归档', onSelect: () => setAction('归档') },
                  {
                    key: 'move',
                    inset: true,
                    label: '移动到标签',
                    onSelect: () => setAction('移动到标签'),
                  },
                ],
              },
              { key: 'after-actions', type: 'separator' },
              { key: 'pinned', type: 'checkbox', defaultChecked: true, label: '保持置顶' },
              { key: 'newest', type: 'radio', label: '最新优先', value: 'newest' },
              { key: 'oldest', type: 'radio', label: '最早优先', value: 'oldest' },
              { key: 'before-delete', type: 'separator' },
              {
                key: 'delete',
                icon: <Trash2 />,
                label: '删除',
                variant: 'destructive',
                onSelect: () => setAction('删除'),
              },
            ]}
          />
        </div>
      </section>
      <Examples
        samples={[
          {
            name: '笔记命令',
            source,
            Demo: Example,
            note: '示例只需安装 menu。上方预览另用 button 定制触发按钮。',
          },
        ]}
      >
        <p>
          通过 items 传入命令、链接、分组、勾选、单选和子菜单。每个选项使用唯一的
          key。勾选和单选默认保持菜单打开，shortcut 只显示提示。
        </p>
        <p>
          按方向键切换选项，Esc 逐层返回。局部换肤时，把 portalContainer 指向同一主题区域内的挂载点。
        </p>
      </Examples>
    </>
  )
}
