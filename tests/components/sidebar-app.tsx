import { StrictMode, useRef, useState } from 'react'
import { Sidebar } from '../../registry/weimo/sidebar'
function Content() {
  const [count, increment] = useState(0)
  return (
    <div style={{ padding: 16, minHeight: 1500 }}>
      <button onClick={() => increment((n) => n + 1)}>计数 {count}</button>
      <p>
        <input aria-label="草稿" defaultValue="Draft" style={{ width: 130 }} />
      </p>
      <input type="range" aria-label="亮度" style={{ width: 226 }} />
      <div id="swipe-zone" style={{ height: 400 }}>
        侧栏滚动区
      </div>
    </div>
  )
}

export function Example() {
  const [mounted, show] = useState(true)
  const [open, change] = useState(false)
  const [keep, lock] = useState(false)
  const [requests, set] = useState(0)
  const [action, custom] = useState(false)
  const [removed, remove] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  return (
    <StrictMode>
      <section data-wm-mode="dark" data-wm-brand="blue" style={{ minHeight: 2000 }}>
        <div style={{ position: 'fixed', right: 8, top: 10, maxWidth: '90vw' }}>
          {!removed && (
            <button id="open" ref={trigger} onClick={() => change(true)}>
              打开 Open
            </button>
          )}
          <button ref={next} onClick={() => show(!mounted)}>
            挂载
          </button>
          <button onClick={() => custom(!action)}>自定义</button>
          <button id="keep" onClick={() => lock(!keep)}>
            拒绝
          </button>
          <span id="requests">{requests}</span>
        </div>
        {mounted && (
          <Sidebar
            ariaLabel="目录"
            open={open}
            returnFocusRef={removed ? next : trigger}
            onClose={() => {
              set((n) => n + 1)
              if (!keep) change(false)
            }}
            showCloseButton
            closeButtonLabel="关闭目录"
            drawerAction={
              action ? (
                <button
                  onClick={() => {
                    remove(true)
                    change(false)
                  }}
                >
                  完成
                </button>
              ) : undefined
            }
          >
            <Content />
          </Sidebar>
        )}
      </section>
    </StrictMode>
  )
}
