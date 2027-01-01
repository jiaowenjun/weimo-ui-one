import { Examples } from './Examples'
import { Example } from './examples/switch'
import source from './examples/switch.tsx?raw'
import { Example as Form } from './examples/switch-form'
import form from './examples/switch-form.tsx?raw'

export default function SwitchPage() {
  return (
    <>
      <section className="surface preview" aria-label="开关">
        <h2>
          开关 <code>switch</code>
        </h2>
        <div className="canvas">
          <Example />
        </div>
      </section>
      <Examples
        samples={[
          { name: '状态文字', source },
          {
            name: '表单',
            source: form,
            Demo: Form,
            note: '选中后提交 name 和 value。取消选中或禁用时不提交。',
          },
        ]}
      >
        <p>
          用 checked 和 onCheckedChange 控制开关。ariaLabel 保持不变，labelOn 和 labelOff 随状态切换。
        </p>
      </Examples>
    </>
  )
}
