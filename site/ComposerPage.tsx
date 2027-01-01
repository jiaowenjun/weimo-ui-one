import type { ComposerProps } from '../registry/weimo/composer'
import { Api } from './Api'
import { Examples } from './Examples'
import Example from './examples/composer'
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
      <Api<ComposerProps>
        name="Composer"
        types={['ComposerProps', 'WdfDocument']}
        rows={[
          [['clientId'], '必填稳定字符串。更换 id 会新建空白草稿，并中止旧实例正在进行的保存。'],
          [
            ['autoEnterEdit', 'onModeChange'],
            '默认直接进入编辑，不自动抢焦点。设为 false 从阅读态开始。回调收到 view 或 edit。',
          ],
          [
            ['onSave'],
            '接收非空 WdfDocument 和 AbortSignal，可返回 Promise。成功后原位展示，失败保留输入。省略时仅保存在当前实例中。',
          ],
          [
            ['onCancel', 'isClosing', 'onExitAnimationEnd'],
            '新建未保存时取消或仅提交空白段落会请求收起。默认自行退场。传 isClosing 后由宿主响应 onCancel 设为 true，收到退场结束通知再移除。',
          ],
          [['title', 'cancelLabel'], '标题默认“新建笔记”，空卡收起按钮名称默认“收起新建”。'],
          [
            ['bottomBar', 'actionSlot', 'hideEditEntry'],
            '设置卡片底栏、头部操作，或隐藏阅读态的编辑入口。',
          ],
          [
            ['renderProps', 'editorProps', 'onConversionError'],
            '配置阅读区与编辑器。转换失败时收到诊断数组和来源 change 或 save，草稿保留。',
          ],
          [['className', 'style'], '为新建卡片的外层容器设置类名和行内样式。'],
        ]}
      />
    </>
  )
}
