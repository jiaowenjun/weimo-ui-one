import { useState } from 'react'
import { Slider } from '../../registry/weimo/slider'

export function Example() {
  const [value, setValue] = useState(0)
  const [log, record] = useState<number[]>([])
  const track = (next: number) => record((prev) => [...prev, next])
  return (
    <form>
      <Slider
        ariaLabel="曝光"
        name="exposure"
        min={-1}
        max={1}
        step={0.25}
        value={value}
        onValueChange={(n) => {
          track(n)
          setValue(n)
        }}
      />
      <button type="button" onClick={() => setValue(0)}>
        归零
      </button>
      <Slider ariaLabel="只读回传" min={0} max={1} step={0.1} value={0.15} onValueChange={track} />
      <Slider ariaLabel="末档" min={0} max={10} step={3} value={20} onValueChange={track} />
      <Slider
        ariaLabel="禁用"
        min={0}
        max={100}
        disabled
        name="disabled"
        value={25}
        onValueChange={track}
      />
      <Slider ariaLabel="零区间" min={3} max={3} value={3} onValueChange={track} />
      <output>{JSON.stringify(log)}</output>
    </form>
  )
}
