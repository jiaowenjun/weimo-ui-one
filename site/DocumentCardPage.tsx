import type { ComponentProps } from 'react'
import type { DocumentCard } from '../registry/weimo/document-card'
import { Api } from './Api'
import { Examples } from './Examples'
import Example from './examples/document-card'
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
      <Api<ComponentProps<typeof DocumentCard>>
        name="DocumentCard"
        types={[
          'DocumentCardProps',
          'WdfDocument',
          'DocumentCardMode',
          'DocumentCardConversionSource',
          'DocumentCardEditStyle',
          'DocumentCardHandle',
        ]}
        rows={[
          [
            ['value', 'defaultValue', 'onChange'],
            '受控时传入已确认的 WdfDocument 并按回调更新。非受控时可给初值，默认空文档。onChange 反映确认结果，输入中的草稿单独保留。',
          ],
          [
            ['mode', 'defaultMode', 'onModeChange'],
            '默认 view，可设为 edit。传 mode 时由宿主根据回调更新模式。Esc 取消编辑。',
          ],
          [
            ['readOnly', 'hideEditEntry'],
            '默认允许编辑并显示入口。只读或文档无效时不能进入编辑。隐藏入口仅移除按钮。',
          ],
          [
            ['save', 'onSave'],
            '传 save(document, signal) 返回 Promise，对勾与 Cmd/Ctrl+S 都等待成功再提交并收起，失败保留草稿。未传 save 时对勾直接确认，快捷键仅调用 onSave(document) 并保持编辑。',
          ],
          [
            ['onConversionError'],
            '转换失败保留草稿，回调收到诊断数组和来源。change 表示常规确认，save 表示快捷键。',
          ],
          [
            ['editStyle', 'inlineExitFollowRef'],
            '默认 auto，视口不超过 640px 时用 dialog，较宽时用 inline。也可固定模式，引用可指定跟随原位收起动画的元素。',
          ],
          [['autoFocus', 'autoFocusPosition'], '默认不自动聚焦。开启后可指定 start 或 end（默认）。'],
          [
            ['title', 'actionSlot', 'bottomBar'],
            '分别设置标题、头部操作和底栏。弹窗模式下标题也用于命名。',
          ],
          [
            ['renderProps', 'editorProps'],
            '传入阅读区与编辑器配置。阅读内容由卡片管理。编辑器支持占位文字、禁用、样式、高度和选区格式回调。',
          ],
          [
            ['ref'],
            'DocumentCardHandle 提供 open、close、focus、clear、getContent、getContentHeight、getSelectionFormat、setBold、toggleBold、setBlockFormat 和 toggleBlockFormat。close 会尝试确认当前草稿。',
          ],
        ]}
      />
    </>
  )
}
