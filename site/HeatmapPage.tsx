import type { HeatmapProps } from '../registry/weimo/heatmap'
import { Api } from './Api'
import { Examples } from './Examples'
import Example from './examples/heatmap'
import source from './examples/heatmap.tsx?raw'

export default function HeatmapPage() {
  return (
    <>
      <section className="surface preview" aria-label="日期热力图预览">
        <h2>
          日期热力图 <code>heatmap</code>
        </h2>
        <Example />
      </section>
      <Examples samples={[{ name: '按天查看记录', source }]}>
        <p>
          每列从周一到周日，最右列是本周。悬停或用 Tab 聚焦可查看日期，点击或按回车选中。传入本地年月日
          YYYY-MM-DD，通过 activeDate 控制选中，空字符串清除选择。
        </p>
      </Examples>
      <Api<HeatmapProps>
        name="Heatmap"
        types={['HeatmapProps', 'HeatmapCell', 'HeatmapDailyCount']}
        rows={[
          [
            ['dailyCounts'],
            '默认空数组。每项包含本地日期 date（YYYY-MM-DD）与数值 count。重复日期取最后一条，缺失、负数和非有限计数按 0 处理。显示本周及前 12 周，周一开始。',
          ],
          [
            ['activeDate', 'onDateSelect'],
            '选中日期由宿主控制，默认无选中。回调收到 (date, cell)，单元格含 date、count、level（0 至 4）、isToday 和 isActive。',
          ],
          [
            ['ariaLabel', 'role', 'className'],
            '外层 div 默认角色 group，名称“日期热力图”。每个日期按钮单独朗读日期与数量。',
          ],
        ]}
      />
    </>
  )
}
