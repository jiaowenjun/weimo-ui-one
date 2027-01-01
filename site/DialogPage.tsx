import { useState } from 'react'
import { Button } from '../registry/weimo/button'
import { Dialog } from '../registry/weimo/dialog'
import { Examples } from './Examples'
import { Example } from './examples/dialog'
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
    </>
  )
}
