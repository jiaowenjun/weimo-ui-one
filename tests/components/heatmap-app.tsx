import { useState } from 'react'
import { Heatmap, type HeatmapCell } from '../../registry/weimo/heatmap'

export function Example() {
  const [selected, setSelected] = useState<HeatmapCell>()
  const [active, setActive] = useState('')
  const now = new Date()
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
  return (
    <div data-wm-mode="auto">
      <Heatmap
        ariaLabel="活动"
        activeDate={active}
        dailyCounts={[{ date: today, count: 6 }]}
        onDateSelect={(date, cell) => {
          if (date === cell.date) setSelected(cell)
        }}
      />
      <output>{selected && JSON.stringify(selected)}</output>
      <button onClick={() => setActive(selected?.date ?? '')}>应用</button>
    </div>
  )
}
