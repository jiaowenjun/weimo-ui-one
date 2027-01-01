import type { ImageViewerProps } from '../registry/weimo/image-viewer'
import { Api } from './Api'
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
      <Api<ImageViewerProps>
        name="ImageViewer"
        types={['ImageViewerProps', 'ImageViewerMode']}
        rows={[
          [
            ['src', 'alt', 'placeholder'],
            '传入图片地址与替代文字。alt 默认空字符串，有信息的图片应补充说明。无地址时显示占位内容，默认 No image selected。',
          ],
          [
            ['imageWidth', 'imageHeight', 'objectFit', 'imageRef'],
            '宽高为数字，成对传入可为缩略图预留比例。适配方式默认 contain，可选 cover。引用指向 img。',
          ],
          [
            ['displayMode', 'onDisplayModeChange'],
            '省略模式时双击图片、按 Enter 或空格打开原图，初始适应宽度。传 actual-size、fit-width 或 fit-height 可直接内嵌。再提供回调会显示菜单，由宿主回写新模式。',
          ],
          [['open'], '默认 true。详情模式下控制是否允许拖动，缩略图的弹窗由组件自行管理。'],
          [['portalContainer'], '指定原图弹窗及模式菜单的挂载容器。'],
          [['onRetry'], '图片加载失败时显示重试按钮，点击后重新加载并通知宿主，可在此更新地址。'],
        ]}
      />
    </>
  )
}
