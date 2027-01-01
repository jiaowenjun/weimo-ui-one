import type { DocumentViewProps } from '../registry/weimo/document-view'
import { Api } from './Api'
import { Examples } from './Examples'
import Example from './examples/document-view'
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
      <Api<DocumentViewProps>
        name="DocumentView"
        types={['DocumentViewProps', 'Diagnostic', 'WdfDocument']}
        rows={[
          [
            ['content'],
            '必填 WdfDocument。按文档对象校验并渲染段落、标题、引用、列表、粗体与换行。更新时传新对象，无需为只读场景安装编辑器。',
          ],
          [['onInvalidDocument'], '校验失败时收到 Diagnostic 数组，页面显示首条错误的代码与位置。'],
          [
            ['className', 'ref'],
            '外层 div 可接收原生属性和引用。正文完全来自 content，不能另传 children 或 dangerouslySetInnerHTML。',
          ],
        ]}
      />
    </>
  )
}
