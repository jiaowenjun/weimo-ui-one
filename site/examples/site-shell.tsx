import { useState } from 'react'
import { SiteShell } from '../../registry/weimo/site-shell'

const items = [
  { id: 'overview', label: '概览', href: '#overview' },
  { id: 'components', label: '组件', href: '#components' },
  { id: 'tokens', label: '设计令牌', href: '#tokens' },
]
export default function Example() {
  const [page, setPage] = useState(items[0]!)
  return (
    <SiteShell
      siteName="weimo-ui-template"
      pageTitle="SiteTemplate"
      navigationGroups={[{ title: '页面模板', items }]}
      activeItemId={page.id}
      onNavigate={setPage}
    >
      <section>
        <h2>{page.label}</h2>
        <p>
          {page.id === 'overview'
            ? '选择左侧导航切换页面，或尝试右上角的主题按钮。'
            : page.id === 'components'
              ? '侧边栏和顶栏会跟随视口调整布局。'
              : '主题支持浅色、深色和跟随系统。'}
        </p>
      </section>
      <section>
        <h2>视口驱动响应式</h2>
        <p>拖动下方滑块。宽度低于 700px 时，左上角的按钮可以打开抽屉。</p>
      </section>
      <section>
        <h2>跨断点保留状态</h2>
        <label>
          页面草稿 <input placeholder="试着输入一段文字" />
        </label>
      </section>
    </SiteShell>
  )
}
