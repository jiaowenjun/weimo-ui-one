import { useRef, useState } from 'react'
import { ImageUploader } from '../../registry/weimo/image-uploader'

export function Example() {
  const [file, set] = useState<File | null>(null)
  const [done, finish] = useState('')
  const [aborted, abort] = useState(0)
  const [mounted, toggle] = useState(true)
  const jobs = useRef<Array<{ ok: () => void; fail: () => void }>>([])
  function send(source: File, signal: AbortSignal) {
    signal.addEventListener('abort', () => abort((n) => n + 1), { once: true })
    return new Promise<string>((resolve, reject) => {
      const number = jobs.current.length + 1
      jobs.current.push({
        ok: () => resolve(number + '-' + source.size),
        fail: () => reject(new Error('offline')),
      })
    })
  }
  return (
    <div data-wm-mode="auto">
      {mounted && (
        <ImageUploader
          aria-label="上传区域"
          file={file}
          onFileChange={set}
          upload={send}
          onUploaded={(_, url) => finish(url || '')}
        />
      )}
      <output>{done || '无结果'}</output>
      <span id="aborted">{aborted}</span>
      <button onClick={() => jobs.current.shift()?.ok()}>完成最早请求</button>
      <button onClick={() => jobs.current.shift()?.fail()}>拒绝最早请求</button>
      <button onClick={() => set(null)}>外部清除</button>
      <button onClick={() => toggle(false)}>卸载</button>
      <textarea aria-label="正文" />
    </div>
  )
}
