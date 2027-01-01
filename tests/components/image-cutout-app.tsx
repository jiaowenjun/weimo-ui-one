import { useState } from 'react'
import { ImageCutout, type ImageCutoutState } from '../../registry/weimo/image-cutout'

const paper =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg width="64" height="48" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="48" fill="white"/><rect x="20" y="16" width="24" height="16" fill="black"/></svg>',
  )

export function Example() {
  const [mode, setMode] = useState('light')
  const [src, setSrc] = useState('')
  const [url, setUrl] = useState('')
  const [pair, setPair] = useState(true)
  const [state, setState] = useState<ImageCutoutState>()
  return (
    <div data-wm-mode={mode}>
      <button onClick={() => setSrc(paper)}>挂载</button>
      <button onClick={() => setSrc('')}>卸载</button>
      <button onClick={() => setPair(false)}>移除副图</button>
      <button onClick={() => setMode('dark')}>深色</button>
      <button onClick={() => setSrc('data:text/plain,broken')}>损坏图片</button>
      <input aria-label="图源" value={url} onChange={(event) => setUrl(event.target.value)} />
      <button onClick={() => setSrc(url)}>加载</button>
      <output>
        {state?.status === 'ready'
          ? [state.asset.blob.type, state.asset.width, state.asset.height, ...state.background].join(' ')
          : state?.status}
      </output>
      {src && <ImageCutout src={src} alt="主图" onStateChange={setState} />}
      {src && pair && <ImageCutout src={src} alt="副图" />}
    </div>
  )
}
