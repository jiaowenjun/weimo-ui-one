import { Examples } from './Examples'
import { Example } from './examples/image-uploader'
import source from './examples/image-uploader.tsx?raw'

export default function ImageUploaderPage() {
  return (
    <>
      <section className="surface preview" aria-label="图片上传预览">
        <h2>
          图片上传 <code>image-uploader</code>
        </h2>
        <Example />
      </section>
      <Examples samples={[{ name: '选择与提交', source }]}>
        <p>
          选择、拖放或粘贴图片，双击预览可查看原图。示例仅在本机模拟提交，图片不会离开浏览器。接入时提供
          upload(file, signal)，取消后可重新提交。也可用 file 和 onFileChange 管理文件。
        </p>
      </Examples>
    </>
  )
}
