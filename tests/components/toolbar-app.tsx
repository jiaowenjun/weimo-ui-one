import { useState } from 'react'
import { Toolbar } from '../../registry/weimo/toolbar'

export function Example() {
  const [events, setEvents] = useState<string[]>([])
  const [visible, setVisible] = useState(true)
  const [disabled, setDisabled] = useState(false)
  const log = (value: string) => setEvents((list) => [...list, value])
  return (
    <div>
      <button onClick={() => setVisible(true)}>还原</button>
      <section style={{ position: 'relative', width: 592, maxWidth: '100%', height: 80 }}>
        <button tabIndex={-1} style={{ position: 'absolute', inset: 0 }} onClick={() => log('穿透')}>
          下层
        </button>
        <Toolbar
          aria-label="工具"
          leftSlot={
            <>
              <button onClick={() => log('新建')}>新建笔记</button>
              <button disabled>不可用</button>
              <button hidden>隐藏操作</button>
            </>
          }
          centerSlot={<a href="#note">查看笔记</a>}
          rightSlot={
            <>
              <span role="group" aria-label="编辑">
                <button hidden>隐藏</button>
                {visible && <button onClick={() => setVisible(false)}>移除</button>}
                <button disabled={disabled} onClick={() => setDisabled(true)}>
                  锁定
                </button>
              </span>
              <button onClick={() => log('完成')}>完成编辑</button>
            </>
          }
        />
      </section>
      <button onClick={() => setVisible(false)}>移除操作</button>
      <output>{JSON.stringify(events)}</output>
    </div>
  )
}
