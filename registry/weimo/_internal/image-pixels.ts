// Adapted from weimo-ui-image 0.1.2, canvas-transparency-model. MIT notice in image-cutout.tsx.
export type RGB = readonly [number, number, number]

export function sampleCorners(data: Uint8ClampedArray, width: number, height: number, size = 12): RGB {
  const n = Math.min(width, height, Math.max(1, Math.floor(size)))
  let r = 0,
    g = 0,
    b = 0
  for (const x0 of [0, width - n]) {
    for (const y0 of [0, height - n]) {
      for (let y = y0; y < y0 + n; y++) {
        for (let x = x0; x < x0 + n; x++) {
          const i = (y * width + x) * 4
          r += data[i]!
          g += data[i + 1]!
          b += data[i + 2]!
        }
      }
    }
  }
  const count = 4 * n * n
  return [Math.round(r / count), Math.round(g / count), Math.round(b / count)]
}

// Preserve the original alpha. The light version feathers the edge while the
// dark version estimates ink coverage against the sampled paper color.
export function separate(data: Uint8ClampedArray, background: RGB, tolerance: number, feather: number) {
  const threshold = Math.max(0, tolerance)
  const range = Math.max(1, Math.hypot(...background) - threshold)
  const light = new Uint8ClampedArray(data)
  const dark = new Uint8ClampedArray(data.length)
  for (let i = 0; i < data.length; i += 4) {
    const distance = Math.hypot(
      data[i]! - background[0],
      data[i + 1]! - background[1],
      data[i + 2]! - background[2],
    )
    const amount = Math.max(0, distance - threshold)
    const alpha = amount === 0 ? 0 : feather <= 0 ? 255 : Math.round(Math.min(amount / feather, 1) * 255)
    const original = data[i + 3]!
    light[i + 3] = Math.round((original * alpha) / 255)
    dark[i] = 245
    dark[i + 1] = 247
    dark[i + 2] = 246
    dark[i + 3] = Math.round(original * Math.min(amount / range, 1))
  }
  return { light, dark }
}

export async function processImage(
  src: string,
  tolerance: number,
  feather: number,
  signal: AbortSignal,
) {
  if (!src.trim()) throw new Error('请提供图片地址')
  const image = new Image()
  const remote = new URL(src, document.baseURI).origin !== location.origin && !src.startsWith('data:')
  image.crossOrigin = 'anonymous'
  image.decoding = 'async'
  const stop = () => image.removeAttribute('src')
  signal.addEventListener('abort', stop, { once: true })
  try {
    image.src = src
    await image.decode()
  } catch {
    throw new Error(
      remote ? '无法读取远程图片，请检查地址和跨域授权' : '无法解码图片，请更换有效的图片文件',
    )
  } finally {
    signal.removeEventListener('abort', stop)
  }
  signal.throwIfAborted()
  const { naturalWidth: width, naturalHeight: height } = image
  if (!width || !height) throw new Error('图片尺寸无效')
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('当前浏览器无法创建 Canvas 2D 上下文')
  try {
    ctx.drawImage(image, 0, 0)
    const pixels = ctx.getImageData(0, 0, width, height).data
    const background = sampleCorners(pixels, width, height)
    const { light, dark } = separate(pixels, background, tolerance, feather)
    const png = (data: Uint8ClampedArray<ArrayBuffer>) => {
      ctx.putImageData(new ImageData(data, width, height), 0, 0)
      // toBlob snapshots the canvas at invocation, so both PNGs can use one canvas.
      return new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((blob) => {
          if (blob) resolve(blob)
          else reject(new Error('无法生成透明 PNG，请更换图片'))
        }, 'image/png'),
      )
    }
    const [a, b] = await Promise.all([png(light), png(dark)])
    return { background, light: { width, height, blob: a }, dark: { width, height, blob: b } }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'SecurityError')
      throw new Error('无法读取跨域图片，请检查图片服务的跨域授权')
    throw error
  } finally {
    canvas.width = canvas.height = 0
  }
}
