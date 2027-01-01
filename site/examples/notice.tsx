import { useState } from 'react'
import { Notice } from '../../registry/weimo/notice'

export default function Example() {
  const [failed, setFailed] = useState(false)
  return (
    <div>
      <button type="button" onClick={() => setFailed(!failed)}>
        {failed ? '清除通知' : '显示失败通知'}
      </button>
      <Notice role="alert">{failed ? '同步失败，请重试' : null}</Notice>
    </div>
  )
}
