import { useState } from 'react'
import { Button } from '../../registry/weimo/button'

export default function SaveButton() {
  const [saved, setSaved] = useState(false)

  return (
    <Button variant="solid" disabled={saved} onClick={() => setSaved(true)}>
      {saved ? '已保存' : '保存笔记'}
    </Button>
  )
}
