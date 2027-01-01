import { useRef, useState } from 'react'
import { Button } from '../../registry/weimo/button'

// Compiled again in the isolated application with its installed copy of Button.
export function Example() {
  const primary = useRef<HTMLButtonElement>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [events, setEvents] = useState<string[]>([])
  const record = (value: string) => setEvents((previous) => [...previous, value])
  return (
    <form
      data-wm-brand="orange-blue"
      data-wm-mode="light"
      onSubmit={(event) => {
        event.preventDefault()
        record('submit')
      }}
    >
      <Button
        ref={primary}
        variant="solid"
        className="custom"
        onClick={(e) => record(primary.current === e.currentTarget ? 'main' : 'bad-ref')}
      >
        新建
      </Button>
      <Button disabled onClick={() => record('disabled')}>
        不可用
      </Button>
      <Button variant="transparent" shape="icon" aria-label="打开菜单" onClick={() => record('icon')}>
        <svg aria-hidden="true" />
      </Button>
      <Button
        shape="pill"
        onClick={() => record('tag')}
        removeLabel="移除待读"
        onRemove={() => record('remove')}
      >
        待读
      </Button>
      <Button
        disabled
        shape="pill"
        removeLabel="移除已读"
        onClick={() => record('disabled')}
        onRemove={() => record('disabled')}
      >
        已读
      </Button>
      <Button type="submit">提交</Button>
      <span id="caption">分享笔记</span>
      <Button shape="icon" variant="glass" aria-labelledby="caption">
        <span aria-hidden="true">↑</span>
      </Button>
      <section data-wm-brand="blue" data-wm-mode="dark">
        <Button variant="solid">局部蓝色</Button>
      </section>
      <Button
        shape="pill"
        suffixCollapsed={collapsed}
        removeLabel="移除收藏"
        onRemove={() => record('remove')}
        onClick={() => setCollapsed(!collapsed)}
      >
        收藏
      </Button>
      <Button>下一项</Button>
      <output>{events.join(',')}</output>
    </form>
  )
}
