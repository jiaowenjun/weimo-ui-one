import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDown, ArrowUpRight, Check, Copy, Layers, Monitor, Moon, Sun } from 'lucide-react'
import catalog from '../registry.json'
import '../registry/weimo/_internal/theme.css'
import './site.css'
import { Coast } from './Coast'
import logo from './weimo.svg'

const brands = { 'orange-blue': '橙蓝', orange: '橙色', blue: '蓝色' }
const modes = [
  { value: 'auto', label: '跟随系统', Icon: Monitor },
  { value: 'light', label: '浅色', Icon: Sun },
  { value: 'dark', label: '深色', Icon: Moon },
]
const steps = [
  {
    title: '设置路径别名',
    hint: '在根目录和应用的 TypeScript 配置中对齐路径。Vite 也应把 @ 指向 src。',
    file: 'tsconfig.json',
    code: JSON.stringify({ compilerOptions: { paths: { '@/*': ['./src/*'] } } }, null, 2),
  },
  {
    title: '选择组件目录',
    hint: '在已有配置中核对组件路径。Weimo 使用独立的 weimo 子目录，保留原有 UI 文件。',
    file: 'components.json · 片段',
    code: JSON.stringify({ aliases: { components: '@/components', utils: '@/lib/utils' } }, null, 2),
  },
  {
    title: '预览品牌主题',
    hint: '在容器上指定品牌和外观。橙蓝组合用橙色强调主操作，蓝色标记选中与焦点。',
    file: 'App.tsx · 示例',
    code: '<main data-wm-brand="orange-blue"\n      data-wm-mode="auto">\n  {children}\n</main>',
  },
] as const

function Example({ file, code }: { file: string; code: string }) {
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setStatus('已复制')
      setTimeout(() => setStatus(''), 2200)
    } catch {
      setStatus('请手动复制')
    }
  }
  return (
    <div className="code">
      <div>
        <span>{file}</span>
        <button onClick={copy} aria-label="复制代码">
          <span role="status">{status}</span>
          {status === '已复制' ? <Check /> : <Copy />}
        </button>
      </div>
      <pre tabIndex={0}>
        <code>{code}</code>
      </pre>
    </div>
  )
}

function Guide() {
  const [step, setStep] = useState<(typeof steps)[number]>(steps[0])
  return (
    <section id="guide" className="section">
      <h2>接入指南</h2>
      <p>先准备 React 19、TypeScript 和支持 CSS Modules 的 Vite 项目。无需预装 Tailwind。</p>
      <div className="guide">
        <div className="steps" role="group" aria-label="接入步骤">
          {steps.map((item, index) => (
            <button key={item.title} aria-pressed={step === item} onClick={() => setStep(item)}>
              <b>{index + 1}</b>
              <span>{item.title}</span>
              {step === item && <small>{item.hint}</small>}
            </button>
          ))}
        </div>
        <Example key={step.title} file={step.file} code={step.code} />
      </div>
    </section>
  )
}

function Catalog() {
  const items: { name: string; title?: string }[] = catalog.items
  return (
    <section id="components" className="section">
      <h2>组件目录</h2>
      {items.length === 0 ? (
        <div className="empty">
          <Layers aria-hidden />
          <div>
            <strong>暂无已发布组件</strong>
            <p>当前可体验品牌主题。首个组件发布后，这里会提供安装地址和使用示例。</p>
          </div>
        </div>
      ) : (
        items.map((item) => (
          <Example
            key={item.name}
            file={item.title ?? item.name}
            code={'npx shadcn add @' + catalog.name + '/' + item.name}
          />
        ))
      )}
    </section>
  )
}

function App() {
  const [brand, setBrand] = useState('orange-blue')
  const [mode, setMode] = useState('auto')
  const preview = 'docs/theme-preview.html?brand=' + brand + '&mode=' + mode
  return (
    <>
      <header>
        <div className="wrap bar">
          <a className="brand" href="#top">
            <img src={logo} alt="" />
            Weimo UI <span>One</span>
          </a>
          <nav aria-label="文档导航">
            <a href="#guide">接入指南</a>
            <a href="#components">组件目录</a>
            <a href={preview}>
              品牌主题 <ArrowUpRight />
            </a>
          </nav>
          <div className="modes" role="group" aria-label="外观">
            {modes.map(({ value, label, Icon }) => (
              <button
                key={value}
                aria-label={label}
                title={label}
                aria-pressed={mode === value}
                onClick={() => {
                  document.documentElement.dataset.wmMode = value
                  setMode(value)
                }}
              >
                <Icon />
              </button>
            ))}
          </div>
        </div>
      </header>
      <main className="wrap">
        <section className="hero">
          <div>
            <div className="eyebrow">
              <i />
              shadcn Registry <span>预览版</span>
            </div>
            <h1>
              按需安装的
              <br />
              <em>React</em> 组件库
            </h1>
            <p>
              只安装需要的组件，源码和样式直接放进你的项目。修改品牌色，按钮、标签与焦点配色随之更新。
            </p>
            <div className="actions">
              <a className="primary" href="#guide">
                接入指南 <ArrowDown />
              </a>
              <a href={preview}>
                体验主题 <ArrowUpRight />
              </a>
            </div>
          </div>
          <div className="stage">
            <div className="palette">
              <Coast />
              <div role="group" aria-label="品牌配色">
                {Object.entries(brands).map(([id, label]) => (
                  <button
                    key={id}
                    aria-pressed={id === brand}
                    onClick={() => {
                      document.documentElement.dataset.wmBrand = id
                      setBrand(id)
                    }}
                  >
                    <i className={id} />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
        <Guide />
        <Catalog />
      </main>
      <footer className="wrap">
        <span>Weimo UI One</span>
        <a href="#top">返回顶部 ↑</a>
      </footer>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
