import type { StatsProps } from '../registry/weimo/stats'
import { Api } from './Api'
import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '../registry/weimo/button'
import { Examples } from './Examples'
import Example from './examples/stats'
import source from './examples/stats.tsx?raw'

export default function StatsPage() {
  const [figures, set] = useState({ notes: 128, words: 12345, days: 36 })
  const refresh = () =>
    set({
      notes: Math.round(40 + Math.random() * 400),
      words: Math.round(500 + Math.random() * 60000),
      days: Math.round(5 + Math.random() * 200),
    })
  return (
    <>
      <section className="surface preview" aria-label="统计组预览">
        <div className="row">
          <h2>
            统计组 <code>stats</code>
          </h2>
          <Button
            aria-label="模拟数据刷新"
            shape="icon"
            variant="transparent"
            size="sm"
            onClick={refresh}
          >
            <RotateCcw />
          </Button>
        </div>
        <div style={{ padding: 16, minWidth: 0 }}>
          <Example {...figures} />
        </div>
      </section>
      <Examples samples={[{ name: '笔记统计', source }]}>
        <p>
          点击右上角刷新数据。数字在一秒内滚动到目标值，每帧都可以用 format 转换单位。为每项指定稳定的
          key，排序时保持动画连续。缺失值显示为长横线，零值正常显示。
        </p>
      </Examples>
      <Api<StatsProps>
        name="Stats"
        types={['StatsProps', 'StatsItem']}
        rows={[
          [
            ['items'],
            '默认空数组。每项必填 label，可提供稳定的 key。数值 value 会过渡，默认取整。用 format(value) 返回格式化字符串。缺失或非有限数值显示破折号，其他节点原样渲染。',
          ],
          [['children'], '可在统计项后追加自定义内容。'],
          [
            ['role', 'aria-label', 'className'],
            '外层 div 默认角色 group，接收原生属性。建议为一组指标提供可访问名称。',
          ],
        ]}
      />
    </>
  )
}
