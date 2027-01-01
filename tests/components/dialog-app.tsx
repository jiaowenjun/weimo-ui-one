import { useState } from 'react'
import { Dialog } from '../../registry/weimo/dialog'

export function Example() {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  const [open, setOpen] = useState(false)
  const [events, setEvents] = useState<string[]>([])
  const record = (s: string) => setEvents((prev) => [...prev, s])

  return (
    <section data-wm-mode="light" data-wm-brand="orange-blue">
      <Dialog title="未就绪" trigger={<button>等待容器</button>} portalContainer={null} open>
        等待
      </Dialog>
      <Dialog
        title="拒绝"
        trigger={<button>受控</button>}
        open={false}
        onOpenChange={(v) => record('open ' + v)}
      >
        不应出现
      </Dialog>
      <Dialog
        title="编辑笔记"
        trigger={<button type="button">修改 (E)</button>}
        description="修改后保存"
        portalContainer={host}
        open={open}
        onOpenChange={setOpen}
        bottomBarLeftSlot={
          <button type="button" onClick={() => setOpen(false)}>
            取消
          </button>
        }
        onSubmit={async (data) => {
          record('submit ' + data.get('title'))
          await new Promise<void>((resolve, reject) => {
            window.addEventListener(
              'finish',
              (event) => {
                if ((event as CustomEvent).detail) resolve()
                else reject(new Error('private server details'))
              },
              { once: true },
            )
          })
          record('saved')
        }}
      >
        <label>
          标题
          <input required name="title" defaultValue="原稿" style={{ maxWidth: '100%' }} />
        </label>
        <Dialog
          trigger={<button type="button">查看历史</button>}
          title="历史版本"
          portalContainer={host}
        >
          <p>上一版</p>
        </Dialog>
      </Dialog>
      <div ref={setHost} id="portal" />
      <output>{events.join(',')}</output>
    </section>
  )
}
