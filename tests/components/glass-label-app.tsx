import { GlassLabel } from '../../registry/weimo/glass-label'
import { useState } from 'react'
export function Example() {
  const [shown, setShown] = useState(true)
  return (
    <section style={{ background: 'white' }}>
      <button onClick={() => setShown(false)}>移除 X</button>
      <div id="media" style={{ position: 'relative', padding: 12 }}>
        <canvas style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
        {shown && (
          <GlassLabel id="label" style={{ position: 'relative' }}>
            笔记
          </GlassLabel>
        )}
      </div>
      <GlassLabel id="large" size="lg">
        相册
      </GlassLabel>
    </section>
  )
}
