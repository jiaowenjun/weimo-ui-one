import type { ImageCutoutProps } from '../registry/weimo/image-cutout'
import { Api } from './Api'
import { Examples } from './Examples'
import Example from './examples/image-cutout'
import source from './examples/image-cutout.tsx?raw'

export default function ImageCutoutPage() {
  return (
    <>
      <section className="surface preview" aria-label="图片去底色预览">
        <h2>
          图片去底色 <code>image-cutout</code>
        </h2>
        <div className="canvas">
          <Example />
        </div>
      </section>
      <Examples samples={[{ name: '几何图去底色', source }]}>
        <p>
          用于背景接近纯色的图片。切换页面明暗主题可查看两种透明 PNG。tolerance 设置背景容差，feather
          控制浅色图边缘的羽化宽度。远程图片需要允许跨域读取。
        </p>
      </Examples>
      <Api<ImageCutoutProps>
        name="ImageCutout"
        types={['ImageCutoutProps', 'ImageCutoutState']}
        rows={[
          [
            ['src', 'alt'],
            '图片地址和替代文字必填。需要读取像素，远程源须允许匿名跨域读取。失败后可点击重试。',
          ],
          [
            ['tolerance', 'feather'],
            '背景容差默认 18，浅色图边缘羽化默认 42。负数按 0 处理，非有限值回退到默认值。',
          ],
          [
            ['onStateChange'],
            '接收 ImageCutoutState。loading 表示处理中，ready 提供背景 RGB 三元组和当前明暗模式的 asset（含 blob、url、width、height），error 提供 Error。对象地址由组件管理，需长期保留时保存 blob。',
          ],
          [['width', 'height', 'className'], '适用于结果 img。未指定尺寸时使用生成图片的宽高。'],
        ]}
      />
    </>
  )
}
