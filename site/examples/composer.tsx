import { useRef, useState } from 'react'
import { Button } from '../../registry/weimo/button'
import { Composer } from '../../registry/weimo/composer'
export default function Example() {
  const [entries, setEntries] = useState<string[]>([])
  const [active, setActive] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const count = useRef(0)
  return (
    <div role="group" aria-label="新建内容示例">
      {entries.map((id) => (
        <Composer
          key={id}
          clientId={id}
          editorProps={{ placeholder: '写下此刻的想法…' }}
          onModeChange={(mode) => setActive(mode === 'edit')}
          onExitAnimationEnd={() => {
            setEntries((items) => items.filter((item) => item !== id))
            requestAnimationFrame(() => trigger.current?.focus())
          }}
        />
      ))}
      <Button
        ref={trigger}
        disabled={active}
        onClick={() => {
          const id = String(++count.current)
          setEntries((items) => [id, ...items])
          setActive(true)
        }}
      >
        新建笔记
      </Button>
    </div>
  )
}
