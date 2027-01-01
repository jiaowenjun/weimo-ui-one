import { Menu, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Sidebar } from '../registry/weimo/sidebar'
import { Button } from '../registry/weimo/button'
import { Preview } from './Preview'
import { Examples } from './Examples'
import { Example } from './examples/sidebar'
import source from './examples/sidebar.tsx?raw'

export default function SidebarPage() {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <>
      <Preview title="常驻侧边栏" hint="sidebar" toggle={false}>
        {() => (
          <div className="sidebar-blank" role="img" aria-label="空白常驻侧边栏预览">
            <strong>常驻侧边栏</strong>
          </div>
        )}
      </Preview>
      <Preview title="抽屉侧边栏" hint="sidebar" toggle={false}>
        {() => (
          <div className="sidebar-trigger">
            <Button
              shape="icon"
              variant="glass"
              ref={trigger}
              aria-label="打开抽屉侧边栏"
              aria-expanded={open}
              aria-haspopup="dialog"
              onClick={() => setOpen(true)}
            >
              <Menu />
            </Button>
            <span>抽屉侧边栏</span>
            <Sidebar
              ariaLabel="抽屉侧边栏"
              open={open}
              drawerOnly
              returnFocusRef={trigger}
              onClose={() => setOpen(false)}
              drawerAction={
                <Button
                  shape="icon"
                  variant="glass"
                  aria-label="关闭抽屉侧边栏示例"
                  onClick={() => setOpen(false)}
                >
                  <X />
                </Button>
              }
            >
              <strong className="sidebar-heading">抽屉侧边栏</strong>
            </Sidebar>
          </div>
        )}
      </Preview>
      <Examples samples={[{ name: '笔记目录', Demo: Example, source }]}>
        <p>
          本站目录使用默认布局。视口达到 700px 时侧边栏常驻，正文需自行预留位置。窄屏下由 open
          控制抽屉，向左滑动、点遮罩或按 Esc 都会请求关闭。示例使用 drawerOnly，在宽屏也能打开抽屉。
        </p>
      </Examples>
    </>
  )
}
