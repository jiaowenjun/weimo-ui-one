import type { MenuProps } from '../registry/weimo/menu'
import { Api } from './Api'
import { useState } from 'react'
import { Archive, Copy, Edit3, Ellipsis, Trash2 } from 'lucide-react'
import { Button } from '../registry/weimo/button'
import { Menu } from '../registry/weimo/menu'
import { Examples } from './Examples'
import Example from './examples/menu'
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
      <Api<MenuProps>
        name="Menu"
        types={['MenuProps', 'MenuItem']}
        rows={[
          [['ariaLabel'], '必填。为菜单触发按钮提供可访问名称。'],
          [
            ['items'],
            '必填 MenuItem 数组。每项提供稳定的 key。类型包括 item（默认命令）、link、checkbox、radio、sub、group、separator。普通操作需 label，链接需 href，分组与子菜单用 items 嵌套。命令通过 onSelect 接收事件。可用 disabled 禁用操作，用 variant 为 destructive 标记危险操作。shortcut 仅显示提示，快捷键由宿主绑定。',
          ],
          [
            ['trigger', 'triggerIcon', 'disabled'],
            '默认使用更多操作按钮，可换图标或传一个能接收事件和 ref 的触发元素。禁用或列表为空时无法打开。',
          ],
          [
            ['open', 'defaultOpen', 'onOpenChange'],
            '默认关闭。open 控制可见性，defaultOpen 仅设初值。回调收到请求的布尔值。',
          ],
          [
            ['radioGroupProps'],
            '用 value 或 defaultValue 匹配 radio 项的 value，onValueChange 收到字符串。复选项各自提供 checked、defaultChecked、onCheckedChange。单选、复选默认保持打开，命令和链接默认关闭，可逐项设置 closeOnClick。',
          ],
          [
            ['side', 'align', 'sideOffset', 'dir'],
            '默认在下方靠末端对齐，间距 6px。side 可选 top、bottom、left、right，align 可选 start、center、end，方向为 ltr（默认）或 rtl。',
          ],
          [
            ['portalContainer', 'className'],
            '指定弹层挂载元素和主菜单类名。省略容器使用默认挂载点，传 null 时等待容器就绪。',
          ],
        ]}
      />
    </>
  )
}
