import { processImage, type RGB } from './image-pixels'

type Result = Awaited<ReturnType<typeof processImage>>
export type Asset = Result['light'] & { url: string }
export type Images = { background: RGB; light: Asset; dark: Asset }
type Entry = { controller: AbortController; users: number; promise: Promise<Images>; images?: Images }

// Retain at most 32 processed results. Object URLs only live while a consumer
// needs them. Concurrent mounts share decoding, processing and both URLs.
const results = new Map<string, Result>()
const active = new Map<string, Entry>()
function remember(key: string, value: Result) {
  results.delete(key)
  results.set(key, value)
  if (results.size > 32) results.delete(results.keys().next().value!)
}

async function create(
  key: string,
  src: string,
  tolerance: number,
  feather: number,
  signal: AbortSignal,
) {
  const result = results.get(key) ?? (await processImage(src, tolerance, feather, signal))
  signal.throwIfAborted()
  remember(key, result)
  const urls: string[] = []
  async function decode(output: Result['light']) {
    const url = URL.createObjectURL(output.blob)
    urls.push(url)
    const image = new Image()
    image.src = url
    await image.decode()
    return { ...output, url }
  }
  try {
    const [light, dark] = await Promise.all([decode(result.light), decode(result.dark)])
    signal.throwIfAborted()
    return { light, dark, background: result.background }
  } catch (error) {
    if (!signal.aborted && results.get(key) === result) results.delete(key)
    for (const url of urls) URL.revokeObjectURL(url)
    throw error
  }
}

function acquire(src: string, tolerance: number, feather: number) {
  if (!src.trim()) throw new Error('图片地址无效')
  const key = JSON.stringify([new URL(src, document.baseURI).href, tolerance, feather])
  let entry = active.get(key)
  if (!entry) {
    const controller = new AbortController()
    const next: Entry = {
      users: 0,
      controller,
      promise: create(key, src, tolerance, feather, controller.signal),
    }
    active.set(key, next)
    next.promise.then(
      (images) => {
        if (controller.signal.aborted) releaseImages(images)
        else next.images = images
      },
      () => {
        if (active.get(key) === next) active.delete(key)
      },
    )
    entry = next
  }
  return { key, entry }
}
function releaseImages(images: Images) {
  URL.revokeObjectURL(images.light.url)
  URL.revokeObjectURL(images.dark.url)
}

export function subscribe(
  src: string,
  tolerance: number,
  feather: number,
  ready: (images: Images) => void,
  fail: (error: unknown) => void,
) {
  let acquired: ReturnType<typeof acquire>
  try {
    acquired = acquire(src, tolerance, feather)
  } catch {
    fail(new Error('图片地址无效'))
    return
  }
  const { key, entry } = acquired
  entry.users++
  let current = true
  entry.promise.then(
    (images) => {
      if (current) ready(images)
    },
    (error) => {
      if (current) fail(error)
    },
  )
  return () => {
    current = false
    entry.users--
    if (entry.users) return
    if (active.get(key) === entry) active.delete(key)
    entry.controller.abort()
    if (entry.images) releaseImages(entry.images)
  }
}
