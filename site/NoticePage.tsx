import type { NoticeProps } from '../registry/weimo/notice'
import { Api } from './Api'
import { Bell, Check, Copy, LoaderCircle, Moon, PanelLeft, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../registry/weimo/button'
import { GlassLabel } from '../registry/weimo/glass-label'
import { Notice } from '../registry/weimo/notice'
import { Examples } from './Examples'
import { Preview } from './Preview'
import Example from './examples/notice'
import source from './examples/notice.tsx?raw'

const samples = [
  { icon: Check, text: '已保存全部更改' },
  { icon: Copy, text: '已复制到剪贴板' },
  { icon: Moon, text: '已切换到深色模式' },
]
export default function NoticePage({ dark }: { dark: boolean }) {
  const [sample, setSample] = useState<(typeof samples)[number]>()
  const [run, start] = useState(0)
  const [progress, setProgress] = useState(0)
  const [title, showTitle] = useState(true)
  const [search, toggleSearch] = useState(false)
  const index = useRef(0)
  useEffect(() => {
    if (!run) return
    const started = performance.now()
    let hold: ReturnType<typeof setTimeout>
    const tick = setInterval(() => {
      const percent = Math.min(100, Math.round(((performance.now() - started) / 3200) * 100))
      setProgress(percent)
      if (percent === 100) {
        clearInterval(tick)
        hold = setTimeout(() => start(0), 3000)
      }
    }, 80)
    return () => {
      clearInterval(tick)
      clearTimeout(hold)
    }
  }, [run])
  return (
    <>
      <Preview
        title="顶栏通知"
        hint="notice"
        glass={dark ? 'dark' : 'light'}
        toggle={false}
        footerExtra={
          <>
            <Button
              shape="icon"
              size="sm"
              variant="transparent"
              aria-label="触发一条居中通知"
              tooltip="触发居中通知"
              onClick={() => {
                start(0)
                setSample(samples[index.current++ % samples.length])
              }}
            >
              <Bell />
            </Button>
            <Button
              shape="icon"
              size="sm"
              variant="transparent"
              aria-label="触发一条常驻加载通知"
              tooltip="触发常驻通知"
              onClick={() => {
                setSample(undefined)
                setProgress(0)
                start((n) => n + 1)
              }}
            >
              <LoaderCircle />
            </Button>
          </>
        }
      >
        {() => (
          <div className="notice-preview">
            <div>
              <Button
                shape="icon"
                variant="glass"
                aria-label="切换标题"
                aria-pressed={title}
                onClick={() => showTitle(!title)}
              >
                <PanelLeft />
              </Button>
              {title && <GlassLabel size="lg">页面标题</GlassLabel>}
            </div>
            <Notice
              duration={run ? undefined : 2400}
              onDismissed={() => setSample(undefined)}
              progress={run ? progress : undefined}
            >
              {run ? (
                <span>{progress === 100 ? '已完成' : '加载中'}</span>
              ) : sample ? (
                <>
                  <sample.icon size={14} aria-hidden="true" />
                  {sample.text}
                </>
              ) : null}
            </Notice>
            <Button
              shape="icon"
              variant="glass"
              aria-label="搜索"
              aria-pressed={search}
              onClick={() => toggleSearch(!search)}
            >
              <Search />
            </Button>
            {search && <input type="search" placeholder="搜索" aria-label="搜索内容" autoFocus />}
          </div>
        )}
      </Preview>
      <Examples samples={[{ name: '常驻错误', Demo: Example, source }]}>
        <p>
          点击铃铛轮换短通知，点击加载图标开始或重启进度。设置 duration 后，在 onDismissed
          中清空内容，保留组件挂载以播放退场动画。进度已满但任务仍在确认时，传入 done={'{false}'}{' '}
          延后显示对勾。
        </p>
      </Examples>
      <Api<NoticeProps>
        name="Notice"
        types={['NoticeProps']}
        rows={[
          [
            ['children', 'role'],
            '传入消息即显示。保留组件并清空内容可播放退场动画。根元素为 div，默认角色 status，可用原生属性调整。',
          ],
          [
            ['duration', 'onDismissed'],
            '传有限正数设置毫秒计时，默认常驻。到期调用一次回调，宿主负责清空消息。更换消息会重新计时。',
          ],
          [
            ['progress'],
            '传数字显示进度环，范围 0 到 100。非有限值按 0 处理。进度环仅作装饰，消息中也应说明进度。',
          ],
          [['done'], '默认进度达到 100 时显示完成标记。可传 false 等待服务端确认，再设为 true。'],
        ]}
      />
    </>
  )
}
