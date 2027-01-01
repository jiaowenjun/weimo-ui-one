export type HeatmapDailyCount = { date: string; count: number }
export type HeatmapCell = HeatmapDailyCount & {
  level: 0 | 1 | 2 | 3 | 4
  isToday: boolean
  isActive: boolean
}

export function localDate(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
}

// The input is a local calendar key. Walk civil dates in UTC so a 23- or
// 25-hour day cannot shift a cell across a week or month boundary.
export function weeks(data: readonly HeatmapDailyCount[], today: string, activeDate: string) {
  const counts = new Map(
    data.map(({ date, count }) => [date, Number.isFinite(count) ? Math.max(0, count) : 0]),
  )
  const cursor = new Date(today + 'T00:00:00Z')
  cursor.setUTCDate(cursor.getUTCDate() - ((cursor.getUTCDay() + 6) % 7) - 12 * 7)
  return Array.from({ length: 13 }, () => {
    let month = ''
    const cells = Array.from({ length: 7 }, (): HeatmapCell => {
      const date = cursor.toISOString().slice(0, 10)
      if (cursor.getUTCDate() === 1) month = cursor.getUTCMonth() + 1 + '月'
      cursor.setUTCDate(cursor.getUTCDate() + 1)
      const count = counts.get(date) ?? 0
      return {
        date,
        count,
        level: count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4,
        isToday: date === today,
        isActive: date === activeDate,
      }
    })
    return { cells, month }
  })
}
