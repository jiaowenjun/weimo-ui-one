import type { SliderProps } from '../registry/weimo/slider'
import { Api } from './Api'
import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Slider } from '../registry/weimo/slider'
import { Examples } from './Examples'
import Example from './examples/slider'
import source from './examples/slider.tsx?raw'

export default function SliderPage() {
  const [value, setValue] = useState(50)
  return (
    <>
      <section className="surface preview" aria-label="滑块">
        <div className="row">
          <h2>
            滑块 <code>slider</code>
          </h2>
          <button type="button" className="restore" aria-label="复位滑块" onClick={() => setValue(50)}>
            <RotateCcw size={15} />
          </button>
        </div>
        <div className="canvas">
          <div className="slider-demo">
            <Slider ariaLabel="数值" min={0} max={100} value={value} onValueChange={setValue} />
            <output>{value}</output>
          </div>
        </div>
      </section>
      <Examples samples={[{ name: '小数步长', source, Demo: Example }]}>
        <p>
          用 value 和 onValueChange 控制数值。step 默认为 1，按 Home 或 End 跳到首尾。设置 disabled
          可禁用操作。
        </p>
      </Examples>
      <Api<SliderProps>
        name="Slider"
        types={['SliderProps']}
        rows={[
          [['ariaLabel'], '必填。为原生范围输入提供可访问名称。'],
          [['min', 'max'], '必填数值上下限。上限不大于下限时停用滑块。'],
          [
            ['value', 'onValueChange'],
            '必填受控数值和回调。输入值限制在区间内并就近对齐步长。拖动或用键盘调整时回调收到数字，宿主负责更新。',
          ],
          [
            ['step'],
            '默认 1。正数步长从 min 起算，不能整除时停在不超过 max 的最后一格。非正数或非有限值按 1 处理。',
          ],
          [['disabled'], '禁用时不能调整，也不参与表单提交。'],
          [['name', 'form'], '指定表单字段名。可用 form 关联外部表单的 id。'],
        ]}
      />
    </>
  )
}
