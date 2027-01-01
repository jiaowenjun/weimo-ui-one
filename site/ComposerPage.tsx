import { Examples } from './Examples'
import { Example } from './examples/composer'
import source from './examples/composer.tsx?raw'

export default function ComposerPage() {
  return (
    <>
      <section className="surface preview" aria-label="新建内容预览">
        <h2>
          新建内容 <code>composer</code>
        </h2>
        <Example />
      </section>
      <Examples samples={[{ name: '在列表中新建', source }]}>
        <p>
          点「新建笔记」插入一张空白卡片。保存后保留在列表中，取消或留空会收起。示例仅在当前页面保存。接入应用时由
          onSave 返回保存请求。
        </p>
      </Examples>
    </>
  )
}
