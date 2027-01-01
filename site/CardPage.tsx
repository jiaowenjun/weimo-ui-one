import type { CardProps } from '../registry/weimo/card'
import { Api } from './Api'
import { useState } from 'react'
import { Copy, Edit3, Ellipsis, Trash2 } from 'lucide-react'
import { Card } from '../registry/weimo/card'
import { Menu } from '../registry/weimo/menu'
import { Button } from '../registry/weimo/button'
import { Switch } from '../registry/weimo/switch'
import { Examples } from './Examples'
import Example from './examples/card'
import source from './examples/card.tsx?raw'

export default function CardPage() {
  const [lines, setLines] = useState(false)
  const [action, setAction] = useState('')
  const title = (
    <>
      卡片标题 <code>card</code>
    </>
  )
  const menu = (
    <Menu
      ariaLabel="更多操作"
      trigger={
        <Button aria-label="更多操作" shape="icon" size="sm">
          <Ellipsis />
        </Button>
      }
      items={[
        { key: 'edit', icon: <Edit3 />, label: '编辑', onSelect: () => setAction('编辑') },
        { key: 'copy', icon: <Copy />, label: '复制', onSelect: () => setAction('复制') },
        {
          key: 'delete',
          icon: <Trash2 />,
          label: '删除',
          variant: 'destructive',
          onSelect: () => setAction('删除'),
        },
      ]}
    />
  )
  const meta = '3 条笔记 · 今天 14:06 更新'
  return (
    <>
      <section className="card-list" aria-label="内容卡片" data-lines={lines}>
        <Card role="group" aria-label="基础卡片预览">
          <p>基础卡片在卡片材质上提供与笔记卡片一致的圆角与内边距。</p>
          <p>打开下方开关可以查看各分区的边界。</p>
        </Card>
        <Card title={title} actionSlot={menu}>
          <p>标题栏与内容区之间保持 1em 的纵向间距，右侧可以放置操作按钮。</p>
        </Card>
        <Card
          title={title}
          actionSlot={menu}
          role="group"
          aria-label="标题栏元信息区基础卡片预览"
          meta={meta}
          metaCollapsible
        >
          <p>
            元信息区默认折叠，点击标题栏右侧的箭头即可展开。再次点击时，箭头转回向右，元信息随之收起。
          </p>
        </Card>
        <Card
          title={title}
          meta={meta}
          actionSlot={menu}
          footerSlot={
            <div className="card-tags" role="group" aria-label="标签栏预览">
              {['笔记', '设计', 'weimo'].map((tag) => (
                <Button key={tag} shape="pill" onClick={() => setAction(tag)}>
                  {tag}
                </Button>
              ))}
            </div>
          }
        >
          <p>底栏位于正文下方，高度随标签或其他内容调整。</p>
        </Card>
        <div className="card-options">
          <Switch
            ariaLabel="切换分区边框"
            checked={lines}
            onCheckedChange={setLines}
            labelOff="已隐藏分区边框"
            labelOn="已显示分区边框"
          />
          <output>{action}</output>
        </div>
      </section>
      <Examples
        samples={[
          {
            name: '读书笔记',
            Demo: Example,
            source,
            note: '示例只需安装 card。上方预览组合 menu、button 与 switch。',
          },
        ]}
      >
        <p>
          用 title、meta、actionSlot 和 footerSlot 组合各分区。metaCollapsible 启用折叠，传入
          metaExpanded 和 onMetaExpandedChange 可以从外部控制。
        </p>
      </Examples>
      <Api<CardProps>
        name="Card"
        types={['CardProps']}
        rows={[
          [['children', 'title'], '正文与标题均可省略。title 接收 React 节点，显示为卡片标题。'],
          [['actionSlot', 'footerSlot'], '分别放置头部操作与底栏内容。'],
          [
            ['meta', 'metaCollapsible'],
            '提供元信息时默认常显。将 metaCollapsible 设为 true 才提供折叠按钮。',
          ],
          [
            ['metaExpanded', 'defaultMetaExpanded', 'onMetaExpandedChange'],
            '可折叠时默认收起。非受控时可指定初值，受控时根据回调收到的布尔值更新 metaExpanded。',
          ],
          [['className', 'ref'], '外层 div 接收原生属性与引用，title 用于卡片标题。'],
        ]}
      />
    </>
  )
}
