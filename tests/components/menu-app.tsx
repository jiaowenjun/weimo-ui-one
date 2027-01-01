import { useState } from 'react'
import { Menu, type MenuItem } from '../../registry/weimo/menu'

export function Example() {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  const [events, setEvents] = useState<string[]>([])
  const record = (s: string) => setEvents((prev) => [...prev, s])
  const items: MenuItem[] = [
    {
      type: 'group',
      key: 'files',
      label: '文件',
      items: [
        { key: 'edit', label: '编辑', shortcut: '⌘E', onSelect: () => record('edit') },
        { key: 'broken', label: '不可用', disabled: true, onSelect: () => record('disabled') },
        {
          key: 'more',
          type: 'sub',
          label: '更多',
          items: [
            { key: 'archive', label: '归档', inset: true, onSelect: () => record('archive') },
            { key: 'move', label: '移动', inset: true },
          ],
        },
      ],
    },
    { key: 'sep', type: 'separator' },
    {
      key: 'pin',
      type: 'checkbox',
      defaultChecked: true,
      label: '置顶',
      onCheckedChange: (v) => record('pin ' + v),
    },
    {
      key: 'reject',
      type: 'checkbox',
      checked: false,
      label: '等待回传',
      onCheckedChange: () => record('request'),
    },
    { key: 'asc', type: 'radio', value: 'asc', label: '升序' },
    { key: 'desc', type: 'radio', value: 'desc', label: '降序' },
    { key: 'link', type: 'link', href: '#done', label: '查看' },
    { key: 'delete', label: '删除', variant: 'destructive' },
  ]
  return (
    <section data-wm-mode="light" data-wm-brand="orange-blue" style={{ padding: 12 }}>
      <Menu
        ariaLabel="打开命令"
        items={items}
        portalContainer={host}
        align="start"
        radioGroupProps={{ defaultValue: 'desc', onValueChange: record }}
      />
      <Menu ariaLabel="等待容器" items={items} open portalContainer={null} />
      <Menu
        ariaLabel="受控"
        trigger={<button type="button">自定义 (M)</button>}
        items={items}
        open={false}
        onOpenChange={(v) => record('open ' + v)}
      />
      <Menu ariaLabel="禁用" items={items} disabled />
      <div id="portal" ref={setHost} />
      <output>{events.join(',')}</output>
    </section>
  )
}
