import { useRef, useState } from 'react'
import { Composer, type WdfDocument } from '../../registry/weimo/composer'

export function Example() {
  const [id, setId] = useState(1)
  const [calls, setCalls] = useState(0)
  const [closed, setClosed] = useState(0)
  const [lost, setLost] = useState(0)
  const [kept, setKept] = useState<WdfDocument>()
  const [cancelled, setCancelled] = useState(0)
  const [closing, setClosing] = useState(false)
  const first = useRef(true)
  async function persist(doc: WdfDocument, signal: AbortSignal) {
    setCalls((n) => n + 1)
    if (first.current) {
      first.current = false
      throw new Error('无法保存')
    }
    await new Promise<void>((resolve) => {
      signal.addEventListener('abort', () => setLost((n) => n + 1), { once: true })
      document.addEventListener('saved', () => resolve(), { once: true })
    })
    if (!signal.aborted) setKept(doc)
  }
  return (
    <div data-wm-mode="auto">
      <button onClick={() => setId((n) => n + 1)}>下一份</button>
      {id === 4 && <button onClick={() => setClosing(true)}>允许收起</button>}
      <output>{[calls, closed, cancelled, lost].join(' / ')}</output>
      <pre hidden>{JSON.stringify(kept)}</pre>
      <Composer
        clientId={String(id)}
        autoEnterEdit={id !== 4}
        {...(id === 4 && { isClosing: closing })}
        onSave={persist}
        onCancel={() => setCancelled((n) => n + 1)}
        onExitAnimationEnd={() => setClosed((n) => n + 1)}
        editorProps={{ placeholder: '输入正文' }}
      />
    </div>
  )
}
