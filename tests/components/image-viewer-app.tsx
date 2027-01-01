import { useState } from 'react'
import { ImageViewer, type ImageViewerMode } from '../../registry/weimo/image-viewer'
const sample =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#f79"/></svg>',
  )
export function Example() {
  const [mode, set] = useState<ImageViewerMode>('fit-width')
  const [src, update] = useState('data:text/plain,broken')
  return (
    <div style={{ width: 'min(100%,270px)' }} data-wm-mode="auto">
      <ImageViewer src={sample} alt="文档预览" imageWidth={800} imageHeight={600} />
      <ImageViewer
        src={sample}
        alt="受控区域"
        displayMode={mode}
        onDisplayModeChange={set}
        style={{ height: 180 }}
      />
      <ImageViewer src={src} alt="修复图" onRetry={() => update(sample)} style={{ height: 100 }} />
      <ImageViewer placeholder="等待图片" />
    </div>
  )
}
