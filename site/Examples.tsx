import { useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { Code } from './Installation'

type Sample = {
  name: string
  source: string
  Demo?: ComponentType
  note?: ReactNode
}

export function Examples({
  samples,
  children,
}: {
  samples: readonly [Sample, ...Sample[]]
  children?: ReactNode
}) {
  const examples = useRef<HTMLDetailsElement>(null)
  // 详情页按需加载时，浏览器首次定位锚点可能早于示例挂载。
  useLayoutEffect(() => {
    if (location.hash === '#examples' && examples.current) {
      examples.current.open = true
      examples.current.scrollIntoView()
    }
  }, [])

  const [selected, setSelected] = useState(samples[0].name)
  const sample = samples.find((item) => item.name === selected) ?? samples[0]
  const [reset, setReset] = useState(0)
  const [alias, setAlias] = useState('@/components')
  const directory = alias.trim().replace(/\/+$/, '') || '@/components'
  const source = sample.source.replaceAll('../../registry/weimo/', () => directory + '/weimo/').trim()
  return (
    <details className="surface install" id="examples" ref={examples}>
      <summary>使用示例</summary>
      <div className="instructions">
        <div className="row example-switcher">
          <div className="choices" role="group" aria-label="示例类型">
            {samples.map((item) => (
              <button
                key={item.name}
                aria-pressed={item === sample}
                onClick={() => setSelected(item.name)}
              >
                {item.name}
              </button>
            ))}
          </div>
          {sample.Demo && (
            <button className="copy" onClick={() => setReset(reset + 1)}>
              重置示例
            </button>
          )}
        </div>
        {sample.note && <p>{sample.note}</p>}
        {sample.Demo && (
          <div className="canvas sample">
            <sample.Demo key={reset} />
          </div>
        )}
        <label className="alias">
          组件目录 <input value={alias} onChange={(e) => setAlias(e.target.value)} />
        </label>
        <Code label="App.tsx" source={source} />
        {children}
      </div>
    </details>
  )
}
