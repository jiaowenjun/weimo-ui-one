import { useState } from 'react'
import { DocumentView, type WdfDocument } from '../../registry/weimo/document-view'

const doc: WdfDocument = {
  schema: 'weimo.document',
  version: 1,
  root: {
    type: 'doc',
    content: [
      ...[1, 2, 3, 4, 5, 6].map((level) => ({
        type: 'heading' as const,
        attrs: { level },
        content: [{ type: 'text' as const, text: '分节 ' + level }],
      })),
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: '第一行\r\n第二行' },
          { type: 'text', text: '<img src=x>', marks: [{ type: 'bold' }] },
        ],
      },
      {
        type: 'blockquote',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: '引文' }] }],
      },
      {
        type: 'ordered_list',
        attrs: { start: 9 },
        content: [
          {
            type: 'list_item',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: '有序' }] }],
          },
        ],
      },
      {
        type: 'bullet_list',
        content: [
          {
            type: 'list_item',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: '长'.repeat(110) }] }],
          },
        ],
      },
    ],
  },
}
const invalid: WdfDocument = {
  ...doc,
  root: { type: 'doc', content: [{ type: 'heading', attrs: { level: 7 }, content: [] }] },
}
export function Example() {
  const [bad, setBad] = useState(false)
  const [code, setCode] = useState('')
  return (
    <div data-wm-mode="auto">
      <button onClick={() => setBad(!bad)}>切换内容</button>
      <output>{code}</output>
      <DocumentView
        content={bad ? invalid : doc}
        onInvalidDocument={(items) => setCode(items[0]!.code)}
        onMouseDown={(e) => {
          if (e.defaultPrevented) setCode('已处理')
        }}
      />
    </div>
  )
}
