import type { AnimatedNumberProps } from '../registry/weimo/animated-number'
import { Api } from './Api'
import { useState, useEffect } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '../registry/weimo/button'
import { Switch } from '../registry/weimo/switch'
import { AnimatedNumber } from '../registry/weimo/animated-number'
import { Examples } from './Examples'
import Example from './examples/animated-number'
import source from './examples/animated-number.tsx?raw'

function clamp(value: number) {
  return Math.min(99999, Math.max(0, value))
}
export default function AnimatedNumberPage() {
  const [value, setValue] = useState(1024)
  const [live, setLive] = useState(false)
  useEffect(() => {
    if (!live) return
    const timer = setInterval(
      () => setValue((n) => clamp(n + Math.round((Math.random() - 0.45) * 160))),
      1200,
    )
    return () => clearInterval(timer)
  }, [live])
  return (
    <>
      <section className="surface preview" aria-label="滚动数字">
        <div className="row">
          <h2>
            数字滚动 <code>animated-number</code>
          </h2>
          <Button aria-label="重置数值" size="sm" shape="icon" onClick={() => setValue(1024)}>
            <RotateCcw />
          </Button>
        </div>
        <div className="stat-preview" role="group" aria-label="统计大数字预览">
          <AnimatedNumber
            className="stat-figure"
            value={value}
            animateOnMount
            format={(current) => Math.round(current).toLocaleString()}
          />
          <div>
            {[-100, -10, 10, 100].map((delta) => (
              <Button key={delta} onClick={() => setValue((n) => clamp(n + delta))}>
                {delta < 0 ? '−' : '+'}
                {Math.abs(delta)}
              </Button>
            ))}
            <Button onClick={() => setValue(Math.round(Math.random() * 99999))}>随机</Button>
          </div>
          <Switch
            ariaLabel="模拟实时刷新"
            checked={live}
            onCheckedChange={setLive}
            labelOn="实时刷新开"
            labelOff="实时刷新关"
          />
        </div>
      </section>
      <Examples
        samples={[
          {
            name: '温度变化',
            source,
            Demo: Example,
            note: '示例只需安装 animated-number。预览另用 button 和 switch。',
          },
        ]}
      >
        <p>
          默认按整数显示，动画用时 1000ms。通过 format 保留小数或添加千位分隔符。连续改变 value
          时，从当前帧继续，减少动态时直接显示目标值。
        </p>
      </Examples>
      <Api<AnimatedNumberProps>
        name="AnimatedNumber"
        types={['AnimatedNumberProps']}
        rows={[
          [['value'], '必填目标数字。更新时从当前显示进度继续过渡，减少动态效果时直接显示目标值。'],
          [
            ['duration', 'easing'],
            '默认 1000 毫秒，使用三次方缓出。可传接收进度并返回数值的缓动函数。非正或非有限时长直接到达目标。',
          ],
          [
            ['format'],
            '接收动画中的数值并返回字符串，默认用 Math.round 取整。显示小数或单位时提供格式函数。',
          ],
          [['animateOnMount'], '默认 false，首次直接显示目标值。设为 true 时从 0 开始。'],
          [['className', 'ref'], '传给外层 span。显示内容由 value 和 format 生成。'],
        ]}
      />
    </>
  )
}
