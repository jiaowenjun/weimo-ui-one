import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Slider } from '../registry/weimo/slider'
import { Examples } from './Examples'
import { Example } from './examples/slider'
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
    </>
  )
}
