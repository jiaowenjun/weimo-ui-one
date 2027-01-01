import { Stats } from '../../registry/weimo/stats'

export default function Example({
  notes = 128,
  words = 12345,
  days = 36,
}: { notes?: number; words?: number; days?: number } = {}) {
  const unit = words < 1000 ? 1 : words < 10000 ? 1000 : 10000
  return (
    <Stats
      aria-label="笔记统计"
      items={[
        { key: 'notes', value: notes, label: '笔记' },
        {
          key: 'words',
          value: words,
          label: unit === 1 ? '字' : unit === 1000 ? '千字' : '万字',
          format: (value) => (value / unit).toFixed(unit === 1 ? 0 : 1),
        },
        { key: 'days', value: days, label: '天' },
      ]}
    />
  )
}
