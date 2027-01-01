import type { DialogProps } from '../registry/weimo/dialog'
import { Api } from './Api'
import { useState } from 'react'
import { Button } from '../registry/weimo/button'
import { Dialog } from '../registry/weimo/dialog'
import { Examples } from './Examples'
import Example from './examples/dialog'
import source from './examples/dialog.tsx?raw'

export default function DialogPage() {
  const [saved, setSaved] = useState(false)
  return (
    <>
      <section className="surface preview" aria-label="操作对话框">
        <div className="row">
          <h2>
            操作对话框 <code>dialog</code>
          </h2>
          <output>{saved ? '已保存' : ''}</output>
        </div>
        <div className="canvas">
          <Dialog
            title="内部操作"
            trigger={<Button type="button">打开内部对话框</Button>}
            onOpenChange={(open) => {
              if (open) setSaved(false)
            }}
            onSubmit={() => setSaved(true)}
          >
            <p>用于组合顶部 FloatBar、内容面板和可选底部操作栏。</p>
          </Dialog>
        </div>
      </section>
      <Examples
        samples={[
          {
            name: '编辑标题',
            source,
            Demo: Example,
            note: '示例只需安装 dialog。上方预览另用 button 作为触发器。',
          },
        ]}
      >
        <p>
          通过 trigger 打开，或通过 open 和 onOpenChange 控制。按 Esc
          或点击遮罩取消，关闭后焦点返回触发按钮。
        </p>
        <p>
          传入 onSubmit
          后自动提供表单和保存按钮。提交中禁止重复操作，失败时保留输入。试着提交只有空格的标题，再修改并保存。
        </p>
      </Examples>
      <Api<DialogProps>
        name="Dialog"
        types={['DialogProps']}
        rows={[
          [
            ['title', 'children', 'description'],
            '标题与内容必填。description 可补充说明。传入 onSubmit 后正文位于内置表单中。',
          ],
          [
            ['trigger', 'open', 'defaultOpen', 'onOpenChange'],
            '触发器为可接收事件和 ref 的单个元素。默认关闭，defaultOpen 只设初值。传 open 后由宿主响应回调并更新布尔值。',
          ],
          [
            ['onSubmit'],
            '接收 FormData，可返回 Promise。保存期间阻止重复提交和用户关闭。成功后请求关闭，抛错或拒绝时保留输入。',
          ],
          [
            ['submitLabel', 'errorMessage'],
            '保存按钮名称默认“保存”。默认失败提示为“保存失败，请重试。”',
          ],
          [['showCloseButton', 'closeLabel'], '默认显示关闭按钮，名称为“关闭对话框”。'],
          [['toolbarLabel', 'toolbarRightSlot'], '顶部工具栏的名称与右侧内容，名称默认“对话框工具栏”。'],
          [
            ['bottomBarLabel', 'bottomBarLeftSlot', 'bottomBarRightSlot'],
            '底部操作栏的名称和左右内容。有底部插槽或提交操作时显示，默认名称为“对话框底部操作栏”。',
          ],
          [
            ['portalContainer', 'className', 'titleClassName'],
            '设置挂载元素、对话框和标题的类名。省略容器使用默认挂载点，传 null 时等待容器就绪。',
          ],
        ]}
      />
    </>
  )
}
