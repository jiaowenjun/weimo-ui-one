import { useState } from 'react'
import { Menu } from '../../registry/weimo/menu'

export default function Example() {
  const [status, setStatus] = useState('草稿')
  const [pinned, setPinned] = useState(false)
  return (
    <div>
      <Menu
        ariaLabel="笔记命令"
        items={[
          { key: 'edit', label: '编辑笔记', onSelect: () => setStatus('正在编辑') },
          { key: 'pin', type: 'checkbox', label: '置顶', checked: pinned, onCheckedChange: setPinned },
          {
            key: 'organize',
            type: 'sub',
            label: '整理',
            items: [
              { key: 'archive', label: '归档', onSelect: () => setStatus('已归档') },
              { key: 'move', label: '移动', disabled: true },
            ],
          },
          { key: 'jump', type: 'link', label: '查看状态', href: '#note-status' },
        ]}
      />
      <output id="note-status">
        {status}
        {pinned ? ' · 已置顶' : ''}
      </output>
    </div>
  )
}
