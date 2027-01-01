import { useState } from 'react'
import { Button } from '../../registry/weimo/button'

export default function TagButton() {
  const [visible, setVisible] = useState(true)
  const [selected, setSelected] = useState(false)

  if (!visible) {
    return <Button onClick={() => setVisible(true)}>恢复标签</Button>
  }

  return (
    <Button
      shape="pill"
      animateWidth
      aria-pressed={selected}
      onClick={() => setSelected(!selected)}
      removeLabel="移除待读标签"
      onRemove={() => setVisible(false)}
    >
      {selected ? '✓ 待读' : '待读'}
    </Button>
  )
}
