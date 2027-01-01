import type { GlassLabelProps } from '../registry/weimo/glass-label'
import { Api } from './Api'
import { GlassLabel } from '../registry/weimo/glass-label'
import { Examples } from './Examples'
import { Preview } from './Preview'
import Example from './examples/glass-label'
import source from './examples/glass-label.tsx?raw'
export default function GlassLabelPage({ dark }: { dark: boolean }) {
  return (
    <>
      <Preview title="磨砂标签" hint="glass-label" glass={dark ? 'dark' : 'light'} toggle={false}>
        {() => (
          <div role="group" aria-label="磨砂标签预览" className="label-preview">
            <GlassLabel>浮动栏</GlassLabel>
            <GlassLabel size="lg">页面标题</GlassLabel>
          </div>
        )}
      </Preview>
      <Examples samples={[{ name: '标题胶囊', Demo: Example, source }]}>
        <p>
          拖动灰度滑块查看文字和边框的变化。小号用于工具栏，大号用于页面标题。图片像素不可读时会使用实色底。
        </p>
      </Examples>
      <Api<GlassLabelProps>
        name="GlassLabel"
        types={['GlassLabelProps']}
        rows={[
          [
            ['children'],
            '放置标题、状态或短文本。前景随底色调整，可在背景容器上用 data-wm-backdrop 指定 light 或 dark。',
          ],
          [['size'], '默认 sm，用于紧凑标签。lg 适合较大的标题。'],
          [
            ['className', 'role'],
            '支持 span 的原生属性，组件内部使用 ref 检测背景。动态状态可设 role 为 status。',
          ],
        ]}
      />
    </>
  )
}
