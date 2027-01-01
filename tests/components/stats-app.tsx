import { useState } from 'react'
import { Stats } from '../../registry/weimo/stats'

export function Example() {
  const [value, set] = useState(0)
  const [reverse, swap] = useState(false)
  const items = [
    { key: 'a', label: '进度', value, format: (num: number) => num.toFixed(2) },
    { key: 'b', label: '新增', value: 0 },
  ]
  return (
    <div data-wm-mode="auto">
      <Stats aria-label="变化" items={reverse ? items.reverse() : items} />
      <button onClick={() => set(100)}>增长</button>
      <button onClick={() => set(-10)}>减少</button>
      <button onClick={() => swap(!reverse)}>调序</button>
      <Stats
        aria-label="缺失"
        items={[
          { value: null, label: '未知' },
          { label: '未设置' },
          { value: NaN, label: '无效' },
          { value: Infinity, label: '溢出' },
          { value: 0, label: '零' },
          { value: <em>昨天</em>, label: '更新' },
        ]}
      >
        <small>明细</small>
      </Stats>
      <div style={{ width: 135 }}>
        <Stats
          aria-label="长文本"
          items={[
            { label: '这个统计指标的名称会换行', value: 12345678901234 },
            { label: 'LongUnbrokenMetricHeading', value: 'NoRecordsAvailable' },
          ]}
        />
      </div>
    </div>
  )
}
