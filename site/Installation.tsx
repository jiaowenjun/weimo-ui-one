import { sitePath } from './paths'
import { useState } from 'react'
import type catalog from '../registry.json'
import { devDependencies } from '../package.json'

const registry = location.origin + sitePath(import.meta.env.WEIMO_REGISTRY_PATH ?? '/r/')

function Copy({ text, label }: { text: string; label: string }) {
  const [message, setMessage] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setMessage('已复制')
    } catch {
      setMessage('请手动复制')
    }
    setTimeout(() => setMessage(''), 2000)
  }
  return (
    <button className="copy" onClick={copy} aria-label={label}>
      <span role="status">{message || label}</span>
    </button>
  )
}

export function Code({ label, source }: { label: string; source: string }) {
  return (
    <div className="snippet">
      <div className="row">
        <code>{label}</code>
        <Copy key={source} text={source} label="复制代码" />
      </div>
      <pre tabIndex={0}>
        <code>{source}</code>
      </pre>
    </div>
  )
}

export function Install({ item }: { item: (typeof catalog.items)[number] }) {
  const { name, dependencies = [] } = item
  const command = 'npx shadcn@' + devDependencies.shadcn + ' add ' + registry + name + '.json'
  return (
    <details className="surface install">
      <summary>
        按需安装 <code>shadcn</code>
      </summary>
      <div className="instructions">
        <p>
          在已初始化 shadcn 的 React 19 项目中运行。<a href={sitePath('/guide/')}>首次接入</a>
        </p>
        <div className="row">
          <code>{name}</code>
          <Copy text={command} label="复制命令" />
        </div>
        <code className="command">{command}</code>
        <p>
          默认导入路径 <code>@/components/weimo/{name}</code>
        </p>
        <p>
          写入 {item.files.length} 个文件，包含共享文件。
          {dependencies.length ? 'CLI 会处理以下直接依赖。' : '无需额外运行依赖。'}
        </p>
        {dependencies.length > 0 && (
          <ul className="packages" aria-label="直接依赖">
            {dependencies.map((dependency) => (
              <li key={dependency}>
                <code>{dependency}</code>
              </li>
            ))}
          </ul>
        )}
        <p>
          自定义目录沿用 <code>aliases.components</code>。已有同名文件时，先在命令末尾添加{' '}
          <code>--dry-run</code> 预览差异，再决定如何合并。
        </p>
      </div>
    </details>
  )
}

export function Guide() {
  const paths = { compilerOptions: { paths: { '@/*': ['./src/*'] } } }
  const config = {
    $schema: 'https://ui.shadcn.com/schema.json',
    style: 'base-nova',
    rsc: false,
    tsx: true,
    tailwind: { config: '', css: 'src/index.css', baseColor: 'neutral', cssVariables: true },
    aliases: { components: '@/components', utils: '@/lib/utils' },
    registries: { '@weimo': registry + '{name}.json' },
  }
  return (
    <>
      <section className="surface prose">
        <h2>接入指南</h2>
        <p>
          适用于 React 19、TypeScript 和支持 CSS Modules 的 Vite 应用。已有 shadcn 配置时，直接在
          <a href={sitePath('/components/button/')}>按钮页面</a>复制安装命令，保留原有组件、预设和主题。
        </p>
      </section>
      <section className="surface prose">
        <h2>1. 设置路径别名</h2>
        <p>在根目录和应用的 TypeScript 配置中对齐路径。Vite 也要把 @ 指向 src。</p>
        <Code label="tsconfig.json · 片段" source={JSON.stringify(paths, null, 2)} />
      </section>
      <section className="surface prose">
        <h2>2. 选择组件目录</h2>
        <p>
          没有 components.json 时可使用下方示例。确保 src/index.css 存在，无需安装
          Tailwind。已有配置时只需合并 registries 中的来源。
        </p>
        <Code label="components.json" source={JSON.stringify(config, null, 2)} />
      </section>
      <section className="surface prose">
        <h2>3. 按需安装</h2>
        <p>
          保持本地预览服务运行。配置以上来源后，可以按名称添加按钮。源码和样式写入组件目录下的 weimo
          文件夹。
        </p>
        <Code label="终端" source={'npx shadcn@' + devDependencies.shadcn + ' add @weimo/button'} />
        <a href={sitePath('/components/button/#examples')}>查看按钮用法</a>
      </section>
    </>
  )
}
