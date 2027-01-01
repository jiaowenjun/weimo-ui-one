import { useState } from 'react'
import { Slider } from '../../registry/weimo/slider'

export default function Example() {
  const [value, setValue] = useState(1)
  return (
    <div>
      <Slider
        ariaLabel="播放速度"
        min={0.5}
        max={2}
        step={0.25}
        value={value}
        onValueChange={setValue}
      />
      <output>{value} 倍速</output>
    </div>
  )
}
