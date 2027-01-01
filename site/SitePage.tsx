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
                  src={'/site/preview.html' + (mini ? '?mini' : '')}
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
    </>
  )
}
