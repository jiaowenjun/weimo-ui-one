import { useState } from 'react'
import { Search, Check, X } from 'lucide-react'
import { Button } from '../registry/weimo/button'
import { Toolbar } from '../registry/weimo/toolbar'
import { Preview } from './Preview'
import { Examples } from './Examples'
import { Example } from './examples/toolbar'
import source from './examples/toolbar.tsx?raw'

const icon = { variant: 'glass', shape: 'icon', size: 'sm' } as const

function Caption({ brightness, text }: { brightness: number; text: string }) {
  const dark = brightness < 0.5
  return (
    <span
      role="status"
      className="toolbar-caption"
      data-dark={dark}
      style={dark ? { borderColor: 'hsl(0 0% ' + (38 + brightness * 120) + '%)' } : undefined}
    >
      {text}
    </span>
  )
}

export default function ToolbarPage({ dark }: { dark: boolean }) {
  const [title, setTitle] = useState('浮动栏')
  return (
    <>
      <Preview title="浮动工具栏" hint="toolbar" glass={dark ? 'dark' : 'light'} toggle={false}>
        {(_, brightness) => (
          <Toolbar
            aria-label="浮动工具栏预览"
            className="toolbar-preview"
            leftSlot={<Caption brightness={brightness} text={title} />}
            rightSlot={
              <span className="toolbar-actions">
                <Button {...icon} aria-label="搜索" onClick={() => setTitle('搜索中')}>
                  <Search />
                </Button>
                <span role="group" aria-label="确认与关闭" data-wm-button-group="">
                  <Button {...icon} aria-label="确认" onClick={() => setTitle('已确认')}>
                    <Check />
                  </Button>
                  <Button {...icon} aria-label="关闭" onClick={() => setTitle('浮动栏')}>
                    <X />
                  </Button>
                </span>
              </span>
            }
          />
        )}
      </Preview>
      <Examples
        samples={[
          {
            name: '翻页与收藏',
            source,
            Demo: Example,
            note: '下面只需安装 toolbar。上方磨砂预览还使用了 button。',
          },
        ]}
      >
        <p>
          将工具栏放在相对定位的容器顶部。leftSlot、centerSlot、rightSlot
          分别放置左侧、中间和右侧内容，空白区域可以点击下方内容。
        </p>
        <p>
          用 Tab 进入或离开按钮组，左右方向键循环切换按钮和链接，Home 和 End
          到达首尾。空间不足时可以横向滚动。
        </p>
      </Examples>
    </>
  )
}
