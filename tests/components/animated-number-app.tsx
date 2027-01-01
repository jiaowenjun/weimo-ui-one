import { useState } from 'react'
import { AnimatedNumber } from '../../registry/weimo/animated-number'
export function Example() {
  const [value, setValue] = useState(0)
  const [count, rerender] = useState(0)
  const [mounted, show] = useState(true)
  return (
    <section style={{ fontSize: 21 }}>
      <button onClick={() => setValue(100)}>升到 100</button>
      <button onClick={() => setValue(-12.5)}>负数</button>
      <button onClick={() => setValue(50)}>中点</button>
      <button onClick={() => rerender((n) => n + 1)}>重绘 {count}</button>
      <button onClick={() => show(!mounted)}>挂载</button>
      {mounted && (
        <>
          <AnimatedNumber id="value" value={value} format={(n) => n.toFixed(3)} />
          <AnimatedNumber id="linear" value={value} easing={(p) => p} format={(n) => n.toFixed(3)} />
          <AnimatedNumber id="instant" duration={0} value={value} />
          <AnimatedNumber id="invalid" duration={Infinity} value={value} />
        </>
      )}
    </section>
  )
}
