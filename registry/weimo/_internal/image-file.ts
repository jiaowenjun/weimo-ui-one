// File selection helpers adapted from weimo-ui-image 0.1.2. See image-uploader.tsx for the MIT notice.
export type ImageFile = { width: number; height: number }

export function accepts(file: File) {
  return !file.type || file.type.startsWith('image/')
}

export function transferred(data: DataTransfer) {
  for (const item of Array.from(data.items)) {
    if (item.kind !== 'file') continue
    const file = item.getAsFile()
    if (file && accepts(file)) return file
  }
  return Array.from(data.files).find(accepts)
}

function namedImage(blob: Blob) {
  const ext = blob.type === 'image/jpeg' ? 'jpg' : blob.type.split('/')[1]?.split('+')[0] || 'png'
  return new File([blob], 'pasted-image-' + Date.now() + '.' + ext, { type: blob.type || 'image/png' })
}

export async function clipboardImage() {
  const items = await navigator.clipboard.read()
  for (const item of items) {
    const mime = item.types.find((type) => type.startsWith('image/'))
    if (mime) return namedImage(await item.getType(mime))
  }
}

export function pastedImage(e: ClipboardEvent) {
  const target = e.target
  if (
    e.defaultPrevented ||
    !e.clipboardData ||
    (target instanceof HTMLElement &&
      (target.isContentEditable || target.closest('textarea,select,input:not([type=file])')))
  )
    return
  const file = transferred(e.clipboardData)
  if (file) return file.name.trim() ? file : namedImage(file)
}

// Dimensions are tied to the File object, never its name. No URLs are cached.
const sizes = new WeakMap<File, ImageFile>()
export async function inspectImage(file: File, signal: AbortSignal) {
  const cached = sizes.get(file)
  if (cached) return cached
  if (!accepts(file)) throw new Error('请选择图片文件')
  const src = URL.createObjectURL(file)
  const img = new Image()
  const release = () => {
    img.removeAttribute('src')
    URL.revokeObjectURL(src)
  }
  signal.addEventListener('abort', release, { once: true })
  try {
    img.src = src
    await img.decode()
    signal.throwIfAborted()
    if (!img.naturalWidth || !img.naturalHeight) throw new Error('图片尺寸无效')
    const size = { width: img.naturalWidth, height: img.naturalHeight }
    sizes.set(file, size)
    return size
  } finally {
    signal.removeEventListener('abort', release)
    if (!signal.aborted) release()
  }
}
