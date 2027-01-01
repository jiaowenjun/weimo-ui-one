import { DocumentCard, type WdfDocument } from '../../registry/weimo/document-card'
const note: WdfDocument = {
  schema: 'weimo.document',
  version: 1,
  root: {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: '窗边的书桌上，有一本摊开的笔记。' }] },
      {
        type: 'blockquote',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: '记下今天读到的一句话。' }] }],
      },
    ],
  },
}
export default function Example() {
  return <DocumentCard title="阅读札记" defaultValue={note} editorProps={{ placeholder: '写点什么…' }} />
}
