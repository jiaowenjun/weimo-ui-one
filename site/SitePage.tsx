import { sitePath } from './paths'
import type { MiniSiteProps } from '../registry/weimo/mini-site'
import type { SiteShellProps } from '../registry/weimo/site-shell'
import { Api } from './Api'
import { useLayoutEffect, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '../registry/weimo/button'
import { Slider } from '../registry/weimo/slider'
import { Examples } from './Examples'
import { Preview } from './Preview'
import miniSource from './examples/mini-site.tsx?raw'
import shell from './examples/site-shell.tsx?raw'

const scale = 672 / 1100

export default function SitePage({ mini = false }: { mini?: boolean }) {
  const title = mini ? '轻量页面' : '应用布局'
  const [percent, setPercent] = useState(100)
  const [drag, setDrag] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [width, setWidth] = useState(990)
  const stage = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = stage.current!
    const resize = () => setWidth(Math.min(990, Math.floor(el.clientWidth / scale)))
    const end = () => setDrag(false)
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    resize()
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      observer.disconnect()
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
  }, [])
  const layout = (width * percent) / 100
  return (
    <>
      <Preview title={title} hint={mini ? 'mini-site' : 'site-shell'} toggle={false}>
        {() => (
          <div className="site-demo">
            <div ref={stage}>
              <div className="site-viewport" data-resizing={drag} style={{ width: layout * scale }}>
                <iframe
                  src={sitePath('/site/preview.html') + (mini ? '?mini' : '')}
                  title={title + '实时预览'}
                  onLoad={() => setLoaded(true)}
                  style={{
                    width: layout,
                    height: 387 / scale,
                    transform: 'scale(' + scale + ')',
                    opacity: loaded ? 1 : 0,
                  }}
                />
              </div>
            </div>
            <div className="site-size" onPointerDown={() => setDrag(true)}>
              <Slider
                ariaLabel="调整预览宽度百分比"
                min={30}
                max={100}
                value={percent}
                onValueChange={setPercent}
              />
              <Button
                shape="icon"
                size="sm"
                variant="transparent"
                aria-label="重置预览宽度百分比"
                onClick={() => setPercent(100)}
              >
                <RotateCcw />
              </Button>
            </div>
          </div>
        )}
      </Preview>
      <Examples samples={[{ name: title, source: mini ? miniSource : shell }]}>
        {mini ? (
          <p>
            全宽单页不引入侧边栏。headline 和 subheadline 都留空时正文直接从顶栏下方开始。可用
            showThemeToggle 隐藏主题按钮。
          </p>
        ) : (
          <p>
            独立页面建议去除 body 的默认边距。点击导航时更新 activeItemId，在 sidebar
            中传入自定义内容可替换默认导航。主题切换限于当前站点。
          </p>
        )}
      </Examples>
      {!mini && (
        <Api<SiteShellProps>
          name="SiteShell"
          types={['SiteShellProps', 'ThemeMode', 'SiteNavigationItem', 'SiteNavigationGroup']}
          rows={[
            [
              ['siteName', 'pageTitle', 'manageDocumentTitle'],
              '站名必填。默认将浏览器标题设为“页名 - 站名”，省略页名时只显示站名。宿主管理标题时传 false。',
            ],
            [
              ['navigationGroups', 'activeItemId'],
              '分组包含 title 和 items，可另设 id。每项提供 id、label、href。用 activeItemId 标记当前链接。',
            ],
            [
              ['onNavigate', 'scrollOnNavigate'],
              '提供回调时接管普通点击，传回完整导航项并关闭抽屉。宿主负责更新选中项。默认滚至页首，传 false 可保留位置。修饰键点击保留链接行为。',
            ],
            [
              ['sidebar', 'sidebarHeader'],
              '默认导航头部显示站名，可用 sidebarHeader 替换。sidebar 可传节点或接收 { close } 的渲染函数，替换整个导航。',
            ],
            [
              ['sidebarAriaLabel', 'showSidebarCloseButton'],
              '侧栏默认名称“侧边栏”，低于 700px 转为抽屉，默认显示关闭按钮。',
            ],
            [
              ['theme', 'defaultTheme', 'onThemeChange', 'showThemeToggle'],
              '局部主题支持 system（默认）、light、dark。非受控时可设初值。提供 theme 后由宿主回写回调中的新主题。默认显示切换按钮。',
            ],
            [
              ['topBarLeading', 'topBarCenter', 'topBarActions'],
              '分别设置顶栏前部、中间和操作区的内容。',
            ],
            [
              ['topBarIslandYield'],
              '默认关闭。启用后，在居中通知标记 data-visible 为 true 时让与它重叠的两侧操作避让。',
            ],
            [
              ['children', 'mainClassName', 'contentClassName', 'contentProps'],
              '传入正文，分别设置 main 和内容容器的类名。contentProps 接收内容容器的其他 div 属性。',
            ],
          ]}
        />
      )}
      {mini && (
        <Api<MiniSiteProps>
          name="MiniSite"
          types={['MiniSiteProps', 'ThemeMode']}
          rows={[
            [
              ['siteName', 'pageTitle', 'manageDocumentTitle'],
              '站名必填。默认将浏览器标题设为“页名 - 站名”，无页名时只显示站名。传 false 可交给宿主管理。',
            ],
            [
              ['headline', 'subheadline'],
              '可选主标题和副标题。两者都省略时不生成标题区，正文紧接顶栏。',
            ],
            [
              ['theme', 'defaultTheme', 'onThemeChange', 'showThemeToggle'],
              '局部主题有 system（默认）、light、dark。非受控时可设初值。传入 theme 后由宿主响应回调更新。默认显示切换按钮。',
            ],
            [
              ['topBarLeading', 'topBarCenter', 'topBarActions'],
              '分别设置顶栏前部、中间和操作区的内容。',
            ],
            [
              ['children', 'mainClassName', 'contentClassName', 'contentProps'],
              '传入正文，分别设置 main 和内容容器的类名。contentProps 可传其余 div 属性。',
            ],
          ]}
        />
      )}
    </>
  )
}
