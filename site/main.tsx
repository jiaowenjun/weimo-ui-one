import { sitePath } from './paths'
import { lazy, Suspense, useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { ChevronLeft, Menu, Monitor, Moon, Sun, X } from 'lucide-react'
import catalog from '../registry.json'
import { Sidebar } from '../registry/weimo/sidebar'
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

const HeatmapPage = lazy(() => import('./HeatmapPage'))
const StatsPage = lazy(() => import('./StatsPage'))
const ImageViewerPage = lazy(() => import('./ImageViewerPage'))
const ImageUploaderPage = lazy(() => import('./ImageUploaderPage'))
const ImageCutoutPage = lazy(() => import('./ImageCutoutPage'))
const DocumentViewPage = lazy(() => import('./DocumentViewPage'))
const DocumentCardPage = lazy(() => import('./DocumentCardPage'))
const ComposerPage = lazy(() => import('./ComposerPage'))
const SitePage = lazy(() => import('./SitePage'))
const SidebarPage = lazy(() => import('./SidebarPage'))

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
const path = location.pathname
  .slice(import.meta.env.BASE_URL.length - 1)
  .replace(/(?:\/index)?\.html$|\/$/, '')
const guide = path === '/guide'
const selected = guide
  ? undefined
  : (components.find((item) => path === '/components/' + item.name) ?? components[0])
if (selected && !path)
  history.replaceState(
    null,
    '',
    sitePath(`/components/${selected.name}/`) + location.search + location.hash,
  )
const title = selected?.title ?? '接入指南'
document.title = title + ' - weimo-ui-one'

function App() {
  const opener = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<keyof typeof modes>('auto')
  const [brand, setBrand] = useState('orange-blue')
  const systemDark = useSyncExternalStore(subscribe, () => system.matches)
  const dark = mode === 'auto' ? systemDark : mode === 'dark'
  const { next, label, Icon } = modes[mode]
  const preview = sitePath('/docs/theme-preview.html') + '?brand=' + brand + '&mode=' + mode
  const closeDrawer = () => setOpen(false)
  function navigation() {
    return (
      <nav aria-label="文档目录">
        <div className="identity">
          <strong>weimo-ui-one</strong>
        </div>
        <div className="links">
          <p>组件</p>
          {components.map((item) => (
            <a
              key={item.name}
              href={sitePath(`/components/${item.name}/`)}
              aria-current={selected === item ? 'page' : undefined}
            >
              {item.title}
            </a>
          ))}
        </div>
        <div className="links">
          <p>使用指南</p>
          <a href={sitePath('/guide/')} aria-current={guide ? 'page' : undefined}>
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
      <Sidebar
        open={open}
        onClose={closeDrawer}
        returnFocusRef={opener}
        ariaLabel="文档侧边栏"
        className="site-sidebar"
        drawerAction={
          <button className="tool" aria-label="关闭侧边栏" onClick={closeDrawer}>
            <X />
          </button>
        }
      >
        {navigation()}
      </Sidebar>
      <main aria-labelledby="page-title">
        <h1 id="page-title" className="sr-only">
          {title}
        </h1>
        <header aria-label="顶部工具栏">
          <button
            className="tool opener"
            aria-label="打开侧边栏"
            ref={opener}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
          <a
            className="tool"
            href={sitePath(guide ? '/' : '/guide/')}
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
            <Install item={selected} />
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
              {selected.name === 'site-shell' && <SitePage />}
              {selected.name === 'document-view' && <DocumentViewPage />}
              {selected.name === 'document-card' && <DocumentCardPage />}
              {selected.name === 'composer' && <ComposerPage />}
              {selected.name === 'image-cutout' && <ImageCutoutPage />}
              {selected.name === 'image-uploader' && <ImageUploaderPage />}
              {selected.name === 'image-viewer' && <ImageViewerPage />}
              {selected.name === 'stats' && <StatsPage />}
              {selected.name === 'heatmap' && <HeatmapPage />}
              {selected.name === 'mini-site' && <SitePage mini />}
              {selected.name === 'sidebar' && <SidebarPage />}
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
