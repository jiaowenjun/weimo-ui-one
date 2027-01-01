import { type CSSProperties, type ReactNode, useEffect, useState } from 'react'
import { Ellipsis, Menu, Share } from 'lucide-react'
import { Button } from '../registry/weimo/button'
import { Code } from './Installation'
import { SaveButton } from './examples/save'
import save from './examples/save.tsx?raw'
import { StarButton } from './examples/star'
import star from './examples/star.tsx?raw'
import { TagButton } from './examples/tag'
import tag from './examples/tag.tsx?raw'

type PreviewProps = {
  title: string
  hint: string
  glass?: 'dark' | 'light'
  toggle?: readonly [name: string, off: string, on: string] | false
  children: (checked: boolean) => ReactNode
}

function stripes(level: number) {
  const position = (level - 12) / 88
  const strength = Math.sin(position * Math.PI)
  const stops = [220, 262, 316, 18, 44].map((hue, index) => {
    const saturation = [58, 55, 50, 64, 72][index]! * strength
    const lightness = level + (index - 2) * 8 * strength
    return `hsl(${hue} ${saturation}% ${lightness}%) ${index * 48}px ${(index + 1) * 48}px`
  })
  return `repeating-linear-gradient(90deg, ${stops.join(', ')}) ${-position * 240}px 0`
}

function Preview({ title, hint, glass, toggle, children }: PreviewProps) {
  const [checked, setChecked] = useState(toggle === undefined)
  const [gray, setGray] = useState<number>()
  useEffect(() => setGray(undefined), [glass])
  const level = gray ?? (glass === 'dark' ? 12 : 100)
  const [name, off, on] = toggle || ['启用' + title, '禁用', '启用']
  return (
    <section className="surface preview" aria-label={title}>
      <div className="row">
        <h2>
          {title} <code>{hint}</code>
        </h2>
        {toggle !== false && (
          <label className="toggle">
            {checked ? on : off}
            <input
              type="checkbox"
              role="switch"
              checked={checked}
              aria-label={name}
              onChange={(e) => setChecked(e.target.checked)}
            />
          </label>
        )}
      </div>
      <div className="canvas" style={glass ? { background: stripes(level) } : undefined}>
        {children(checked)}
      </div>
      {glass && (
        <input
          className="shade"
          type="range"
          aria-label={title + '背景灰度'}
          min={12}
          max={100}
          value={level}
          style={{ '--fill': (level - 12) / 88 } as CSSProperties}
          onChange={(e) => setGray(e.target.valueAsNumber)}
        />
      )}
    </section>
  )
}

const samples = [
  { name: '文字', Demo: SaveButton, source: save },
  { name: '图标', Demo: StarButton, source: star },
  { name: '胶囊', Demo: TagButton, source: tag },
] as const

function Examples() {
  const [sample, setSample] = useState<(typeof samples)[number]>(samples[0])
  const [reset, setReset] = useState(0)
  const [alias, setAlias] = useState('@/components')
  const source = sample.source
    .replace('../../registry/weimo/', alias.trim().replace(/\/+$/, '') + '/weimo/')
    .trim()
  return (
    <section className="surface prose" id="examples">
      <div className="row">
        <h2>使用示例</h2>
        <button className="copy" onClick={() => setReset(reset + 1)}>
          重置示例
        </button>
      </div>
      <div className="choices" role="group" aria-label="示例类型">
        {samples.map((item) => (
          <button key={item.name} aria-pressed={item === sample} onClick={() => setSample(item)}>
            {item.name}
          </button>
        ))}
      </div>
      <div className="canvas">
        <sample.Demo key={reset} />
      </div>
      <label className="alias">
        组件目录 <input value={alias} onChange={(e) => setAlias(e.target.value)} />
      </label>
      <Code label="App.tsx" source={source} />
      <p>
        每种用法共用一个安装入口。默认按钮不提交表单，显式设置 <code>type="submit"</code>{' '}
        才会提交。图标按钮需提供可访问名称，胶囊的移除操作有独立的名称和事件。
      </p>
    </section>
  )
}

function RemovableLabel() {
  const [visible, setVisible] = useState(true)
  return visible ? (
    <Button
      shape="pill"
      prefixIcon={null}
      variant="glass"
      removeLabel="移除可关闭标签"
      onRemove={() => setVisible(false)}
    >
      可关闭标签
    </Button>
  ) : (
    <Button shape="pill" prefixIcon={null} onClick={() => setVisible(true)}>
      恢复可关闭标签
    </Button>
  )
}

const sizes = [
  ['md', '菜单', '打开菜单'],
  ['sm', '小号菜单', '小号 · 打开菜单'],
  ['xs', '极小号菜单', '极小号 · 打开菜单'],
] as const

function IconRow({ glass, disabled }: { glass?: boolean; disabled: boolean }) {
  return sizes.slice(0, glass ? 2 : 3).map(([size, label, tooltip]) => (
    <Button
      key={size}
      disabled={disabled}
      shape="icon"
      variant={glass ? 'glass' : 'transparent'}
      aria-label={label}
      tooltip={tooltip}
      size={size}
    >
      <Menu />
    </Button>
  ))
}

export function ButtonPage({ dark }: { dark: boolean }) {
  const mode = dark ? 'dark' : 'light'
  return (
    <>
      <Preview title="文本按钮" hint="button">
        {(enabled) => (
          <>
            <Button disabled={!enabled}>文本按钮</Button>
            <Button disabled={!enabled} variant="transparent">
              幽灵文本按钮
            </Button>
          </>
        )}
      </Preview>
      <Preview title="幽灵图标按钮" hint='shape="icon"'>
        {(enabled) => <IconRow disabled={!enabled} />}
      </Preview>
      <Preview title="磨砂图标按钮" hint='variant="glass"' glass={mode}>
        {(enabled) => <IconRow glass disabled={!enabled} />}
      </Preview>
      <Preview title="磨砂图标按钮组" hint="data-wm-button-group" glass={mode}>
        {(enabled) =>
          (['md', 'sm'] as const).map((size) => (
            <span
              key={size}
              data-wm-button-group=""
              role="group"
              aria-label={size === 'md' ? '操作' : '小号操作'}
            >
              <Button
                disabled={!enabled}
                variant="glass"
                size={size}
                shape="icon"
                aria-label="分享"
                tooltip="分享"
              >
                <Share />
              </Button>
              <Button
                disabled={!enabled}
                variant="glass"
                size={size}
                shape="icon"
                aria-label="更多"
                tooltip="更多"
              >
                <Ellipsis />
              </Button>
            </span>
          ))
        }
      </Preview>
      <Preview title="胶囊材质" hint='shape="pill"' glass={mode} toggle={false}>
        {() => (
          <>
            <Button shape="pill" prefixIcon={null}>
              普通胶囊
            </Button>
            <Button shape="pill" variant="glass" prefixIcon={null}>
              磨砂胶囊
            </Button>
          </>
        )}
      </Preview>
      <Preview title="胶囊插槽" hint="prefixIcon · onRemove" toggle={false}>
        {() => (
          <>
            <Button shape="pill">写作/日记</Button>
            <RemovableLabel />
          </>
        )}
      </Preview>
      <Preview title="胶囊材质切换" hint="variant" toggle={['切换磨砂态', '默认态', '磨砂态']}>
        {(glass) => (
          <Button shape="pill" variant={glass ? 'glass' : 'default'}>
            写作/日记
          </Button>
        )}
      </Preview>
      <Preview title="胶囊长度切换" hint="animateWidth" toggle={['切换长标签', '短标签', '长标签']}>
        {(long) => (
          <Button shape="pill" animateWidth>
            {long ? '观察宽度变化的长标签' : '短标签'}
          </Button>
        )}
      </Preview>
      <Preview title="品牌主操作" hint='variant="solid"'>
        {(enabled) => (
          <Button disabled={!enabled} variant="solid">
            新建笔记
          </Button>
        )}
      </Preview>
      <Examples />
    </>
  )
}
