import { Examples } from './Examples'
import { Example } from './examples/image-cutout'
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
    </>
  )
}
