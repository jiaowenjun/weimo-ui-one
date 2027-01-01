import type { ImageUploaderProps } from '../registry/weimo/image-uploader'
import { Api } from './Api'
import { Examples } from './Examples'
import Example from './examples/image-uploader'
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
      <Api<ImageUploaderProps>
        name="ImageUploader"
        types={['ImageUploaderProps', 'ImageUploaderActionApi']}
        rows={[
          [
            ['file', 'onFileChange'],
            '省略 file 时组件管理单个文件。受控时传 File 或 null，根据回调更新文件。选择、拖放和粘贴时会检查图片能否解码。',
          ],
          [
            ['upload', 'onUploaded'],
            '确认时调用 upload(file, signal)，返回 Promise，可解析为字符串或无返回值。取消会中止信号，宿主应把信号传给请求。成功后回调收到 (file, result)，失败可重试。',
          ],
          [['onCheck'], '未提供 upload 时可用此无参回调处理确认。两者都省略时只选择与预览。'],
          [
            ['onActionsChange'],
            '提供回调会隐藏内置操作栏，宿主通过接口接管操作。hasFile、canPasteClipboardImage、canCheck 表示可用状态。select 选择，paste 粘贴，check 确认，cancel 中止，close 中止并清空。',
          ],
          [
            ['title', 'description', 'clipboardSourceLabel'],
            '默认依次为“上传图片”“拖放、选择或粘贴图片”“来自剪贴板”。',
          ],
          [
            ['inputProps'],
            '传入文件输入框的属性，默认 accept 为 image/*。type 和 onChange 由组件管理。',
          ],
          [['className', 'panelClassName'], '分别为外层 div 与内层面板追加类名。'],
        ]}
      />
    </>
  )
}
