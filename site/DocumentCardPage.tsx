import { Examples } from './Examples'
import { Example } from './examples/document-card'
import source from './examples/document-card.tsx?raw'
export default function DocumentCardPage() {
  return (
    <>
      <section className="surface preview" aria-label="读写卡片预览">
        <h2>
          读写卡片 <code>document-card</code>
        </h2>
        <Example />
      </section>
      <Examples samples={[{ name: '原位编辑', source }]}>
        <p>
          点铅笔开始编辑。宽屏在原位展开，窄屏切换为对话框。按 Esc
          取消，点对勾确认。本例仅在当前页面保留修改。接入异步保存时传入 save，失败后可继续编辑。
        </p>
      </Examples>
    </>
  )
}
