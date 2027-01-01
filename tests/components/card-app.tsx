import { useState } from 'react'
import { Card } from '../../registry/weimo/card'
export function Example() {
  const [requested, setRequested] = useState(false)
  return (
    <form>
      <Card id="bare" title={null} meta="" actionSlot={false} footerSlot={false}>
        bare
      </Card>
      <Card id="only" actionSlot={<button type="button">操作</button>} footerSlot={0} />
      <Card title="笔记" meta={<a href="#note">详情</a>} metaCollapsible>
        内容
      </Card>
      <Card
        id="controlled"
        meta="附加"
        metaCollapsible
        metaExpanded={false}
        onMetaExpandedChange={setRequested}
      />
      <Card id="static" meta={0}>
        统计
      </Card>
      <output>{String(requested)}</output>
    </form>
  )
}
