function luminance(r: number, g: number, b: number) {
  const linear = (byte: number) => {
    const c = byte / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

// A transparent pixel exposes the next layer. A protected image instead needs
// a solid surface: the color of its parent says nothing about the visible image.
type Media = HTMLImageElement | HTMLCanvasElement | HTMLVideoElement
function isMedia(node: EventTarget | null): node is Media {
  return (
    node instanceof HTMLImageElement ||
    node instanceof HTMLCanvasElement ||
    node instanceof HTMLVideoElement
  )
}

function sample(media: Media, rect: DOMRect, ctx: CanvasRenderingContext2D) {
  const [width, height] =
    media instanceof HTMLImageElement
      ? [media.naturalWidth, media.naturalHeight]
      : media instanceof HTMLVideoElement
        ? [media.videoWidth, media.videoHeight]
        : [media.width, media.height]
  const box = media.getBoundingClientRect()
  if (!width || !height || !box.width || !box.height) return
  const { objectFit, objectPosition } = getComputedStyle(media)
  const fit = Math.min(box.width / width, box.height / height)
  let scale = 0 // object-fit: fill uses independent x/y scales
  if (objectFit === 'cover') scale = Math.max(box.width / width, box.height / height)
  if (objectFit === 'contain') scale = fit
  if (objectFit === 'scale-down') scale = Math.min(1, fit)
  if (objectFit === 'none') scale = 1
  const w = scale ? width * scale : box.width
  const h = scale ? height * scale : box.height
  const [px, py] = objectPosition.split(' ')
  const offset = (position = '50%', space: number) =>
    position.endsWith('%') ? (parseFloat(position) * space) / 100 : parseFloat(position) || 0
  const x = box.x + offset(px, box.width - w)
  const y = box.y + offset(py, box.height - h)
  const positions = [
    [0.5, 0.5],
    [0.18, 0.18],
    [0.82, 0.18],
    [0.18, 0.82],
    [0.82, 0.82],
  ] as const
  ctx.clearRect(0, 0, 5, 1)
  let n = 0
  for (const [u, v] of positions) {
    const sx = Math.floor(((rect.x + rect.width * u - x) * width) / w)
    const sy = Math.floor(((rect.y + rect.height * v - y) * height) / h)
    if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue
    ctx.drawImage(media, sx, sy, 1, 1, n++, 0, 1, 1)
  }
  if (!n) return
  const pixels = ctx.getImageData(0, 0, n, 1).data
  let sum = 0,
    weight = 0
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3]!
    sum += luminance(pixels[i]!, pixels[i + 1]!, pixels[i + 2]!) * alpha
    weight += alpha
  }
  return weight ? sum / weight : undefined
}

// Average CSS gradient stops on the nearest painted layer.
function painted(node: Element) {
  const { backgroundImage, backgroundColor } = getComputedStyle(node)
  if (backgroundImage.includes('url(')) return null
  const colors = (backgroundImage + ' ' + backgroundColor).matchAll(
    /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/g,
  )
  let r = 0,
    g = 0,
    b = 0,
    weight = 0
  for (const [, red, green, blue, opacity] of colors) {
    const alpha = Number(opacity ?? 1)
    if (alpha <= 0.05) continue
    r += Number(red) * alpha
    g += Number(green) * alpha
    b += Number(blue) * alpha
    weight += alpha
  }
  if (weight) return luminance(r / weight, g / weight, b / weight)
}

export function watchGlass(node: HTMLElement | null) {
  if (!node) return () => {}
  const element = node
  const doc = element.ownerDocument
  let context: CanvasRenderingContext2D | null = null
  const blocked = new WeakMap<HTMLImageElement, string>()
  const mediaPresent = () =>
    doc.images.length ||
    doc.getElementsByTagName('canvas').length ||
    doc.getElementsByTagName('video').length
  function read() {
    const explicit = element.closest<HTMLElement>('[data-wm-backdrop]')?.dataset.wmBackdrop
    if (explicit === 'light' || explicit === 'dark') return explicit === 'light' ? 1 : 0
    if (mediaPresent()) {
      const rect = element.getBoundingClientRect()
      const stack = doc.elementsFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
      const index = stack.indexOf(element)
      if (index >= 0) {
        for (const layer of stack.slice(index + 1)) {
          if (isMedia(layer)) {
            if (layer instanceof HTMLImageElement && blocked.get(layer) === layer.currentSrc) return null
            if (!context) {
              const canvas = doc.createElement('canvas')
              canvas.width = 5
              canvas.height = 1
              context = canvas.getContext('2d', { willReadFrequently: true })
            }
            if (!context) return null
            try {
              const value = sample(layer, rect, context)
              if (value !== undefined) return value
            } catch {
              // A tainted buffer must never be reused for a later same-origin image.
              if (layer instanceof HTMLImageElement) blocked.set(layer, layer.currentSrc)
              context = null
              return null
            }
          }
          const color = painted(layer)
          if (color !== undefined) return color
        }
      }
    }
    for (let node = element.parentElement; node; node = node.parentElement) {
      const value = painted(node)
      if (value !== undefined) return value
    }
  }
  let frame = 0
  function update() {
    const value = read()
    const tone =
      value === undefined ? undefined : value === null ? 'opaque' : value < 0.5 ? 'dark' : 'light'
    if (element.dataset.wmTone !== tone) {
      if (tone) element.dataset.wmTone = tone
      else delete element.dataset.wmTone
    }
    const line = value != null && value < 0.5 ? 'hsl(0 0% ' + (38 + value * 120) + '%)' : ''
    if (element.style.getPropertyValue('--wm-glass-line') !== line)
      element.style.setProperty('--wm-glass-line', line)
  }
  function schedule() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        update()
      })
  }
  const controller = new AbortController()
  const options = { signal: controller.signal, capture: true, passive: true }
  const observer = new MutationObserver(() => {
    if (mediaPresent()) schedule()
    else update()
  })
  for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
    observer.observe(ancestor, {
      childList: true,
      attributeFilter: ['style', 'class', 'data-wm-backdrop', 'data-wm-mode'],
    })
  }
  observer.observe(element, { attributeFilter: ['data-wm-backdrop'] })
  const resize = new ResizeObserver(schedule)
  resize.observe(element)
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', schedule, options)
  window.addEventListener(
    'scroll',
    () => {
      if (mediaPresent()) schedule()
    },
    options,
  )
  window.addEventListener('resize', schedule, options)
  for (const name of ['load', 'error', 'loadeddata', 'seeked', 'timeupdate']) {
    doc.addEventListener(
      name,
      (event) => {
        if (event.target instanceof HTMLImageElement) blocked.delete(event.target)
        if (isMedia(event.target)) schedule()
      },
      options,
    )
  }
  update()
  return () => {
    controller.abort()
    observer.disconnect()
    resize.disconnect()
    cancelAnimationFrame(frame)
    delete element.dataset.wmTone
    element.style.removeProperty('--wm-glass-line')
  }
}
