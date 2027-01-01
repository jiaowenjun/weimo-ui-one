import type { SwitchProps } from '../registry/weimo/switch'
import { Api } from './Api'
import { Examples } from './Examples'
import Example from './examples/switch'
import source from './examples/switch.tsx?raw'
import Form from './examples/switch-form'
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
      <Api<SwitchProps>
        name="Switch"
        types={['SwitchProps']}
        rows={[
          [['ariaLabel'], '必填。为开关提供稳定的可访问名称，开关状态由 checked 表达。'],
          [
            ['checked', 'onCheckedChange'],
            '必填受控布尔值和回调。点击、空格或 Enter 请求切换，宿主回写新值。表单重置时由宿主重设状态。',
          ],
          [['labelOn', 'labelOff'], '自定义开启、关闭时的可见文案，可传 React 节点。'],
          [
            ['disabled', 'required'],
            '禁用时不可切换且不提交。启用 required 时需选中才能通过原生表单校验。',
          ],
          [
            ['name', 'value', 'form'],
            '原生复选框的字段名、选中时提交的字符串和关联表单 id。未选中时不提交该字段。',
          ],
        ]}
      />
    </>
  )
}
