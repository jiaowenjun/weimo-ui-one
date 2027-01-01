import { useState } from 'react'
import { SiteShell, type ThemeMode } from '../../registry/weimo/site-shell'
const pages = [
  { id: 'notes', label: '我的笔记', href: '#notes' },
  { id: 'favorites', label: '收藏', href: '#favorites' },
]
export function Example() {
  const [page, select] = useState('notes')
  const [visible, setVisible] = useState(false)
  const [custom, replace] = useState(false)
  const [pending, request] = useState<ThemeMode>('light')
  const [theme, apply] = useState<ThemeMode>('system')
  return (
    <SiteShell
      siteName="笔记"
      pageTitle={page}
      activeItemId={page}
      theme={theme}
      onThemeChange={request}
      navigationGroups={[{ title: '导航', items: pages }]}
      onNavigate={(item) => select(item.id)}
      topBarIslandYield
      topBarCenter={
        visible && (
          <div style={{ width: 300, height: 30 }} data-visible="true">
            正在保存
          </div>
        )
      }
      sidebar={custom ? ({ close }) => <button onClick={close}>自定义关闭</button> : null}
    >
      <input aria-label="草稿" defaultValue="" />
      <button onClick={() => apply(pending)}>应用 {pending}</button>
      <button onClick={() => replace(!custom)}>切换侧栏</button>
      <button onClick={() => setVisible(!visible)}>通知</button>
    </SiteShell>
  )
}
