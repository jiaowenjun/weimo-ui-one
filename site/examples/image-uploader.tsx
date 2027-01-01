import { ImageUploader } from '../../registry/weimo/image-uploader'

// 本地模拟服务。接入时将文件、取消信号交给应用的上传接口。
function upload(_file: File, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, 1200)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true },
    )
  })
}
export default function Example() {
  return <ImageUploader role="group" aria-label="图片上传区域预览" upload={upload} />
}
