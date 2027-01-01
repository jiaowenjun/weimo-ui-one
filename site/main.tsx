import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { ChevronLeft, Menu, Monitor, Moon, Sun, X } from 'lucide-react'
import catalog from '../registry.json'
import { Guide, Install } from './Installation'
import '../registry/weimo/_internal/theme.css'
import './site.css'

const ButtonPage = lazy(() => import('./ButtonPage'))
const TreePage = lazy(() => import('./TreePage'))
const BreadcrumbPage = lazy(() => import('./BreadcrumbPage'))

const SliderPage = lazy(() => import('./SliderPage'))

const SwitchPage = lazy(() => import('./SwitchPage'))

const ToolbarPage = lazy(() => import('./ToolbarPage'))

const MenuPage = lazy(() => import('./MenuPage'))

const DialogPage = lazy(() => import('./DialogPage'))

const CardPage = lazy(() => import('./CardPage'))

const GlassLabelPage = lazy(() => import('./GlassLabelPage'))

const AnimatedNumberPage = lazy(() => import('./AnimatedNumberPage'))

const NoticePage = lazy(() => import('./NoticePage'))

const modes = {
  auto: { next: 'light', label: '切换到浅色主题', Icon: Monitor },
  light: { next: 'dark', label: '切换到深色主题', Icon: Sun },
  dark: { next: 'auto', label: '切换到跟随系统主题', Icon: Moon },
} as const
const brands = { 'orange-blue': '橙蓝', orange: '橙色', blue: '蓝色' }
const system = matchMedia('(prefers-color-scheme: dark)')
function subscribe(onChange: () => void) {
  system.addEventListener('change', onChange)
  return () => system.removeEventListener('change', onChange)
}
const components = catalog.items
const path = location.pathname.replace(/(?:\/index)?\.html$|\/$/, '')
const guide = path === '/guide'
const selected = guide
  ? undefined
  : (components.find((item) => path === '/components/' + item.name) ?? components[0])
if (selected && !path)
  history.replaceState(null, '', '/components/' + selected.name + '/' + location.search + location.hash)
const title = selected?.title ?? '接入指南'
document.title = title + ' - weimo-ui-one'

function App() {
  const drawer = useRef<HTMLDialogElement>(null)
  const [mode, setMode] = useState<keyof typeof modes>('auto')
  const [brand, setBrand] = useState('orange-blue')
  const systemDark = useSyncExternalStore(subscribe, () => system.matches)
  const dark = mode === 'auto' ? systemDark : mode === 'dark'
  const { next, label, Icon } = modes[mode]
  const preview = '/docs/theme-preview.html?brand=' + brand + '&mode=' + mode
  useEffect(() => {
    const desktop = matchMedia('(min-width: 700px)')
    const close = () => drawer.current?.close()
    desktop.addEventListener('change', close)
    return () => desktop.removeEventListener('change', close)
  }, [])
  async function closeDrawer() {
    const panel = drawer.current
    if (!panel?.open || panel.hasAttribute('data-closing')) return
    // close() 会立即移除原生遮罩。退出期间保留模态焦点，过渡取消时也要完成关闭。
    panel.dataset.closing = ''
    const motion = panel.getAnimations()
    if (motion.length) await Promise.allSettled(motion.map((animation) => animation.finished))
    panel.close()
    delete panel.dataset.closing
  }
  function navigation(mobile = false) {
    return (
      <nav aria-label="文档目录">
        <div className="identity">
          <strong>weimo-ui-one</strong>
          {mobile && (
            <button className="tool" aria-label="关闭侧边栏" onClick={closeDrawer}>
              <X />
            </button>
          )}
        </div>
        <div className="links">
          <p>组件</p>
          {components.map((item) => (
            <a
              key={item.name}
              href={'/components/' + item.name + '/'}
              aria-current={selected === item ? 'page' : undefined}
            >
              {item.title}
            </a>
          ))}
        </div>
        <div className="links">
          <p>使用指南</p>
          <a href="/guide/" aria-current={guide ? 'page' : undefined}>
            接入指南
          </a>
          <a href={preview}>品牌主题</a>
        </div>
        <div className="links palette">
          <p>品牌配色</p>
          <div role="group" aria-label="品牌配色">
            {Object.entries(brands).map(([id, name]) => (
              <button
                key={id}
                aria-pressed={brand === id}
                onClick={() => {
                  setBrand(id)
                  document.documentElement.dataset.wmBrand = id
                  closeDrawer()
                }}
              >
                <i className={id} />
                {name}
              </button>
            ))}
          </div>
        </div>
      </nav>
    )
  }
  return (
    <div className="layout">
      <aside className="surface">{navigation()}</aside>
      <dialog
        className="surface drawer"
        ref={drawer}
        aria-label="侧边栏"
        onCancel={(e) => {
          e.preventDefault()
          closeDrawer()
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeDrawer()
        }}
      >
        {navigation(true)}
      </dialog>
      <main>
        <h1 className="sr-only">{title}</h1>
        <header aria-label="顶部工具栏">
          <button
            className="tool opener"
            aria-label="打开侧边栏"
            onClick={() => drawer.current?.showModal()}
          >
            <Menu />
          </button>
          <a
            className="tool"
            href={guide ? '/' : '/guide/'}
            aria-label={guide ? '返回组件目录' : '返回接入指南'}
          >
            <ChevronLeft />
          </a>
          <button
            className="tool mode"
            title={label}
            aria-label={label}
            onClick={() => {
              setMode(next)
              document.documentElement.dataset.wmMode = next
            }}
          >
            <Icon />
          </button>
        </header>
        {selected ? (
          <>
            <Install name={selected.name} />
            <Suspense fallback={<p role="status">正在加载示例…</p>}>
              {selected.name === 'button' && <ButtonPage dark={dark} />}
              {selected.name === 'tree' && <TreePage />}
              {selected.name === 'breadcrumb' && <BreadcrumbPage />}
              {selected.name === 'slider' && <SliderPage />}
              {selected.name === 'switch' && <SwitchPage />}
              {selected.name === 'toolbar' && <ToolbarPage dark={dark} />}
              {selected.name === 'menu' && <MenuPage />}
              {selected.name === 'dialog' && <DialogPage />}
              {selected.name === 'card' && <CardPage />}
              {selected.name === 'glass-label' && <GlassLabelPage dark={dark} />}
              {selected.name === 'animated-number' && <AnimatedNumberPage />}
              {selected.name === 'notice' && <NoticePage dark={dark} />}
            </Suspense>
          </>
        ) : (
          <Guide />
        )}
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
