import { useState } from 'react'
import { ImageViewer, type ImageViewerMode } from '../registry/weimo/image-viewer'
import { Examples } from './Examples'
import source from './examples/image-viewer.tsx?raw'
import sample from './assets/image-view.png'

export default function ImageViewerPage() {
  const [mode, setMode] = useState<ImageViewerMode>('fit-width')
  return (
    <>
      <section className="surface preview" aria-label="图片查看预览">
        <h2>
          图片查看 <code>image-viewer</code>
        </h2>
        <div className="image-examples">
          <ImageViewer alt="示例文档" src={sample} imageWidth={640} imageHeight={480} />
          <ImageViewer
            alt="非图片示例"
            src="data:text/plain,not-an-image"
            imageWidth={1}
            imageHeight={1}
          />
          <ImageViewer placeholder="等待上传图片" />
          <div className="image-detail">
            <ImageViewer alt="文档细节" src={sample} displayMode={mode} onDisplayModeChange={setMode} />
          </div>
        </div>
      </section>
      <Examples samples={[{ name: '查看原图', source }]}>
        <p>
          双击缩略图或聚焦后按回车打开原图。右上角可切换适应宽度、适应高度和
          100%，超出视口时拖动查看细节。传入 displayMode 和 onDisplayModeChange 可在页面内切换模式。
        </p>
      </Examples>
    </>
  )
}
