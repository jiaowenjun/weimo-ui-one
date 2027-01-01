import { useRef, useState } from 'react'
import { Sidebar } from '../../registry/weimo/sidebar'

export default function Example() {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button
        type="button"
        ref={trigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        打开笔记目录
      </button>
      <Sidebar
        ariaLabel="笔记目录"
        drawerOnly
        showCloseButton
        open={open}
        returnFocusRef={trigger}
        onClose={() => setOpen(false)}
      >
        <nav aria-label="笔记导航" style={{ padding: 20 }}>
          <strong>笔记目录</strong>
          <p>
            <a href="#examples" onClick={() => setOpen(false)}>
              全部笔记
            </a>
          </p>
        </nav>
      </Sidebar>
    </>
  )
}
