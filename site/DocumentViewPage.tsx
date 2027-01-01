import { Examples } from './Examples'
import { Example } from './examples/document-view'
import source from './examples/document-view.tsx?raw'

export default function DocumentViewPage() {
  return (
    <>
      <section className="surface preview" aria-label="文档阅读预览">
        <h2>
          文档阅读 <code>document-view</code>
        </h2>
        <Example />
      </section>
      <Examples samples={[{ name: '只读文档', source }]}>
        <p>
          传入 WDF 文档即可阅读。支持六级标题、正文、粗体、引用和列表。格式不合法时，onInvalidDocument
          返回问题代码和字段路径。
        </p>
      </Examples>
    </>
  )
}
