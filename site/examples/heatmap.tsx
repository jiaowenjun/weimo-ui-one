import { useState } from 'react'
import { Heatmap } from '../../registry/weimo/heatmap'

const offsets = [-84, -83, -76, -69, -60, -43, -29, -14, -13, -12, -6, -2, 0]
const counts = [1, 2, 4, 6, 1, 3, 5, 1, 2, 4, 6, 3, 2]
export default function Example() {
  const [activeDate, setDate] = useState('')
  const dailyCounts = offsets.map((offset, index) => {
    const date = new Date()
    date.setDate(date.getDate() + offset)
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return { date: [date.getFullYear(), month, day].join('-'), count: counts[index]! }
  })
  return <Heatmap dailyCounts={dailyCounts} activeDate={activeDate} onDateSelect={setDate} />
}
