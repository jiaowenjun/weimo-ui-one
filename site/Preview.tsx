import { type ReactNode, useEffect, useState } from 'react'
import { Slider } from '../registry/weimo/slider'
import { Switch } from '../registry/weimo/switch'

type PreviewProps = {
  title: string
  hint: string
  glass?: 'dark' | 'light'
  toggle?: readonly [name: string, off: string, on: string] | false
  footerExtra?: ReactNode
  children: (checked: boolean, brightness: number) => ReactNode
}

// Core paints whole-byte sRGB stripes. Passing HSL directly leaves fractional
// channels in the gradient even when getComputedStyle() reports rounded RGB.
function stripes(level: number) {
  const position = (level - 12) / 88
  const strength = position === 1 ? 0 : Math.sin(position * Math.PI)
  const colors = [220, 262, 316, 18, 44].map((hue, index) => {
    const saturation = [0.58, 0.55, 0.5, 0.64, 0.72][index]! * strength
    const lightness = Math.min(1, Math.max(0.03, (level + (index - 2) * 8 * strength) / 100))
    const amplitude = saturation * Math.min(lightness, 1 - lightness)
    function channel(offset: number) {
      const k = (offset + hue / 30) % 12
      return Math.round(255 * (lightness - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
    }
    return [channel(0), channel(8), channel(4)] as const
  })
  const stops = colors.map(
    (rgb, index) => 'rgb(' + rgb.join(', ') + ') ' + index * 48 + 'px ' + (index + 1) * 48 + 'px',
  )
  const linear = (i: 0 | 1 | 2) => {
    const value = colors.reduce((sum, rgb) => sum + rgb[i], 0) / (255 * colors.length)
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return {
    background: 'repeating-linear-gradient(90deg, ' + stops.join(', ') + ') ' + -position * 240 + 'px 0',
    brightness: 0.2126 * linear(0) + 0.7152 * linear(1) + 0.0722 * linear(2),
  }
}

export function Preview({ title, hint, glass, toggle, footerExtra, children }: PreviewProps) {
  const [checked, setChecked] = useState(toggle === undefined)
  const [gray, setGray] = useState<number>()
  useEffect(() => setGray(undefined), [glass])
  const level = gray ?? (glass === 'dark' ? 12 : 100)
  const canvas = glass ? stripes(level) : undefined
  const [name, off, on] = toggle || ['启用' + title, '禁用', '启用']
  return (
    <section className="surface preview" aria-label={title}>
      <div className="row">
        <h2>
          {title} <code>{hint}</code>
        </h2>
        {toggle !== false && (
          <Switch
            ariaLabel={name}
            checked={checked}
            labelOn={on}
            labelOff={off}
            onCheckedChange={setChecked}
          />
        )}
      </div>
      <div className="canvas" style={canvas && { background: canvas.background }}>
        {children(checked, canvas?.brightness ?? 1)}
      </div>
      {glass && (
        <div className="shade">
          <Slider
            ariaLabel={title + '背景灰度'}
            min={12}
            max={100}
            value={level}
            onValueChange={setGray}
          />
          {footerExtra}
        </div>
      )}
    </section>
  )
}
