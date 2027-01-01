import type { ButtonProps } from '../registry/weimo/button'
import { Api } from './Api'
import { useState } from 'react'
import { Ellipsis, Menu, Share } from 'lucide-react'
import { Button } from '../registry/weimo/button'
import { Preview } from './Preview'
import { Examples } from './Examples'
import SaveButton from './examples/save'
import save from './examples/save.tsx?raw'
import StarButton from './examples/star'
import star from './examples/star.tsx?raw'
import TagButton from './examples/tag'
import tag from './examples/tag.tsx?raw'

const samples = [
  { name: '文字', Demo: SaveButton, source: save },
  { name: '图标', Demo: StarButton, source: star },
  { name: '胶囊', Demo: TagButton, source: tag },
] as const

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

export default function ButtonPage({ dark }: { dark: boolean }) {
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
      <Examples samples={samples}>
        <p>
          图标按钮需提供可访问名称。默认按钮不提交表单，显式设置 <code>type="submit"</code> 才会提交。
        </p>
      </Examples>
      <Api<ButtonProps>
        name="Button"
        types={['ButtonProps']}
        rows={[
          [
            ['children', 'shape'],
            '必填按钮内容。外形默认 default，可选 icon 或 pill。后四项胶囊设置只用于 pill。',
          ],
          [['aria-label', 'aria-labelledby'], '纯图标按钮必须提供其中一种可访问名称。'],
          [
            ['variant', 'size'],
            '样式默认 default，可选 solid、transparent、glass。尺寸为 xs、sm、md（默认）或 lg。',
          ],
          [
            ['type', 'onClick', 'ref'],
            '主按钮接受原生 button 属性，默认 type 为 button。提交表单需显式传 submit。ref 指向主按钮。',
          ],
          [
            ['bordered', 'tooltip', 'disabled'],
            '边框默认开启。提示文字用于悬停或聚焦。禁用时同时停用主操作和移除操作。',
          ],
          [['prefixIcon'], '胶囊前缀默认为 #，传图标元素替换，传 null 隐藏。'],
          [['suffixIcon', 'suffixCollapsed'], '设置胶囊尾部图标及折叠状态。'],
          [['animateWidth'], '传 true 时，胶囊内容变化会触发宽度过渡。'],
          [
            ['onRemove', 'removeLabel'],
            '同时提供移除事件和按钮名称。回调接收点击事件，由宿主移除标签，不触发主按钮。',
          ],
        ]}
      />
    </>
  )
}
