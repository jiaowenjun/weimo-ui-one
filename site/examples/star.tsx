import { useState } from 'react'
import { Button } from '../../registry/weimo/button'

export default function StarButton() {
  const [starred, setStarred] = useState(false)

  return (
    <Button
      shape="icon"
      variant="glass"
      aria-label="收藏笔记"
      tooltip={starred ? '取消收藏' : '收藏笔记'}
      aria-pressed={starred}
      onClick={() => setStarred(!starred)}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
        <path
          d="M12 2l3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5 1.2-7-5-5 7-1Z"
          stroke="currentColor"
          fill={starred ? 'currentColor' : 'none'}
        />
      </svg>
    </Button>
  )
}
