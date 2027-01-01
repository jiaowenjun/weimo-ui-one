import { Examples } from './Examples'
import { Example } from './examples/heatmap'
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
    </>
  )
}
