import { useState } from 'react'
import { MiniSite } from '../../registry/weimo/mini-site'

export function Example() {
  const [heading, show] = useState(true)
  const [mounted, setMounted] = useState(true)
  return mounted ? (
    <MiniSite
      siteName="主页"
      pageTitle="发布"
      manageDocumentTitle={heading}
      showThemeToggle={heading}
      defaultTheme="dark"
      topBarLeading={<span>导航</span>}
      topBarCenter={<span>状态</span>}
      topBarActions={<button onClick={() => show(!heading)}>标题</button>}
      headline={heading ? '单页站壳' : undefined}
      subheadline={heading ? '说明' : undefined}
      contentProps={{ id: 'contents' }}
      mainClassName="mini"
      contentClassName="copy"
    >
      <button onClick={() => setMounted(false)}>卸载</button>
    </MiniSite>
  ) : (
    <p>已卸载</p>
  )
}
