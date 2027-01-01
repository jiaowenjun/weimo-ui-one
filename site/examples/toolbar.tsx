import { useState } from 'react'
import { Toolbar } from '../../registry/weimo/toolbar'

export default function Example() {
  const [page, setPage] = useState(1)
  const [favorites, setFavorites] = useState<number[]>([])
  const saved = favorites.includes(page)
  return (
    <div style={{ position: 'relative', width: '100%', minHeight: 52 }}>
      <Toolbar
        aria-label="笔记操作"
        leftSlot={
          <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>
            上一篇
          </button>
        }
        centerSlot={<output>第 {page} 篇</output>}
        rightSlot={
          <>
            <button
              type="button"
              aria-pressed={saved}
              onClick={() =>
                setFavorites(saved ? favorites.filter((n) => n !== page) : [...favorites, page])
              }
            >
              收藏
            </button>
            <button type="button" onClick={() => setPage(page + 1)}>
              下一篇
            </button>
          </>
        }
      />
    </div>
  )
}
