import { useState } from 'react'
import { AnimatedNumber } from '../../registry/weimo/animated-number'
export default function Example() {
  const [value, setValue] = useState(-12.5)
  return (
    <div>
      <AnimatedNumber value={value} format={(n) => n.toFixed(2)} /> °C{' '}
      <button type="button" onClick={() => setValue((n) => -n)}>
        切换正负
      </button>
    </div>
  )
}
