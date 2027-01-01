import { useState, type ReactNode } from 'react'
import { Notice } from '../../registry/weimo/notice'

export function Example() {
  const [message, set] = useState<ReactNode>()
  const [generation, bump] = useState(0)
  const [dismissals, record] = useState<number[]>([])
  const [mounted, show] = useState(true)
  const [progress, update] = useState<number>()
  const [done, confirm] = useState<boolean>()
  const [duration, time] = useState(600)
  return (
    <section>
      <button onClick={() => set('第一条')}>开始 A</button>
      <button onClick={() => set('第二条')}>更新 B</button>
      <button onClick={() => bump((n) => n + 1)}>刷新</button>
      <button onClick={() => set(null)}>清空</button>
      <button onClick={() => show(!mounted)}>挂载</button>
      <button
        onClick={() => {
          time(0)
          set(0)
        }}
      >
        数字零
      </button>
      <button
        onClick={() => {
          time(Infinity)
          set('加载中')
          update(-3)
        }}
      >
        任务
      </button>
      <button onClick={() => update(50)}>一半</button>
      <button
        onClick={() => {
          update(120)
          confirm(false)
        }}
      >
        待确认
      </button>
      <button
        onClick={() => {
          update(100)
          confirm(undefined)
          set('已完成')
        }}
      >
        完成
      </button>
      <div id="log">{dismissals.join(',')}</div>
      {mounted && (
        <Notice
          id="notice"
          duration={duration}
          onDismissed={() => record((items) => [...items, generation])}
          progress={progress}
          done={done}
        >
          {message}
        </Notice>
      )}
      {[false, true, '', undefined].map((value, i) => (
        <Notice key={i} className="empty">
          {value}
        </Notice>
      ))}
    </section>
  )
}
