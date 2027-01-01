import { useState } from 'react'
import {
  DocumentCard,
  type DocumentCardMode,
  type WdfDocument,
} from '../../registry/weimo/document-card'
const initial: WdfDocument = {
  schema: 'weimo.document',
  version: 1,
  root: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '原文' }] }] },
}
export function Example() {
  const [mode, setMode] = useState<DocumentCardMode>('view')
  const [note, setNote] = useState(initial)
  const [calls, setCalls] = useState(0)
  const [mounted, setMounted] = useState(true)
  const [aborted, setAborted] = useState(false)
  function save(_doc: WdfDocument, signal: AbortSignal) {
    setCalls((x) => x + 1)
    return new Promise<void>((resolve, reject) => {
      signal.addEventListener('abort', () => setAborted(true), { once: true })
      document.addEventListener(
        'complete-write',
        (event) => ((event as CustomEvent<boolean>).detail ? resolve() : reject(new Error('失败'))),
        { once: true },
      )
    })
  }
  return (
    <div data-wm-mode="auto">
      <button onClick={() => setMounted(false)}>卸载</button>
      <output>
        {calls} / {aborted ? '中止' : mode}
      </output>
      <pre hidden>{JSON.stringify(note)}</pre>
      {mounted && (
        <DocumentCard
          title="读写测试"
          mode={mode}
          onModeChange={setMode}
          value={note}
          onChange={setNote}
          save={save}
          bottomBar={<span>随笔</span>}
        />
      )}
    </div>
  )
}
