import { useEffect, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react'
import { subscribe, type Asset, type Images } from './_internal/cutout-cache'
import type { RGB } from './_internal/image-pixels'
import './_internal/theme.css'
import styles from './image-cutout.module.css'

/* Adapted from weimo-ui-image 0.1.2 · canvas-transparency.
MIT License

Copyright (c) 2025 jiaowenjun

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
export type ImageCutoutState =
  | { status: 'loading' }
  | { status: 'ready'; asset: Asset; background: RGB }
  | { status: 'error'; error: Error }

export type ImageCutoutProps = Omit<
  ComponentPropsWithoutRef<'img'>,
  'src' | 'alt' | 'srcSet' | 'children'
> & {
  src: string
  alt: string
  tolerance?: number
  feather?: number
  onStateChange?: (state: ImageCutoutState) => void
}

// Observe the actual image and its ancestors, not unrelated document mutations.
function useTone(ready: boolean) {
  const ref = useRef<HTMLImageElement>(null)
  const [tone, setTone] = useState<'light' | 'dark' | null>(null)
  useLayoutEffect(() => {
    const image = ref.current
    if (!ready || !image) return
    const media = matchMedia('(prefers-color-scheme: dark)')
    const sync = () => {
      const scheme = getComputedStyle(image).colorScheme.split(/\s+/)
      const dark = scheme.includes('dark') && (!scheme.includes('light') || media.matches)
      setTone(dark ? 'dark' : 'light')
    }
    const observer = new MutationObserver(sync)
    for (let el: HTMLElement | null = image; el; el = el.parentElement) {
      observer.observe(el, {
        attributeFilter: ['class', 'style', 'data-wm-mode', 'data-theme', 'data-image-theme'],
      })
    }
    sync()
    media.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', sync)
    }
  }, [ready])
  return { ref, tone }
}

export function ImageCutout({ tolerance = 18, feather = 42, ...props }: ImageCutoutProps) {
  const t = Number.isFinite(tolerance) ? Math.max(0, tolerance) : 18
  const f = Number.isFinite(feather) ? Math.max(0, feather) : 42
  return <Cutout key={JSON.stringify([props.src, t, f])} {...props} tolerance={t} feather={f} />
}

function Cutout({
  src,
  alt,
  tolerance,
  feather,
  onStateChange,
  className,
  ...props
}: ImageCutoutProps & { tolerance: number; feather: number }) {
  const [result, set] = useState<Images | Error | null>(null)
  const [attempt, retry] = useState(0)
  const images = result instanceof Error ? null : result
  const { ref, tone } = useTone(!!images)
  const listener = useRef(onStateChange)
  useLayoutEffect(() => {
    listener.current = onStateChange
  })
  useLayoutEffect(
    () =>
      subscribe(src, tolerance, feather, set, (error) => {
        set(error instanceof Error ? error : new Error('图片去底色失败'))
      }),
    [src, tolerance, feather, attempt],
  )

  useEffect(() => {
    if (result instanceof Error) listener.current?.({ status: 'error', error: result })
    else if (result && tone)
      listener.current?.({ status: 'ready', asset: result[tone], background: result.background })
    else if (!result) listener.current?.({ status: 'loading' })
  }, [result, tone])

  if (result instanceof Error)
    return (
      <span role="alert" data-wm-ui="" className={styles.error}>
        {result.message}
        <button
          type="button"
          onClick={() => {
            set(null)
            retry((n) => n + 1)
          }}
        >
          重试
        </button>
      </span>
    )
  if (!images)
    return (
      <span role="status" className={styles.loading}>
        正在处理图片
      </span>
    )
  const asset = images[tone ?? 'light']
  return (
    <img
      {...props}
      data-wm-ui=""
      data-natural={props.height == null || undefined}
      ref={ref}
      alt={alt}
      src={asset.url}
      className={[styles.image, className].filter(Boolean).join(' ')}
      width={props.width ?? asset.width}
      height={props.height ?? asset.height}
    />
  )
}
