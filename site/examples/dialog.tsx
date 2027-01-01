import { useState } from 'react'
import { Dialog } from '../../registry/weimo/dialog'

export default function Example() {
  const [title, setTitle] = useState('新笔记')
  return (
    <div>
      <Dialog
        title="编辑标题"
        trigger={<button type="button">编辑标题</button>}
        description="标题不能为空。"
        onSubmit={(data) => {
          const next = String(data.get('title') ?? '').trim()
          if (!next) throw new Error('empty')
          setTitle(next)
        }}
        errorMessage="请输入有效标题。"
      >
        <label>
          标题 <input name="title" required defaultValue={title} />
        </label>
      </Dialog>
      <output>{title}</output>
    </div>
  )
}
