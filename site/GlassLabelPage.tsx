import { GlassLabel } from '../registry/weimo/glass-label'
import { Examples } from './Examples'
import { Preview } from './Preview'
import { Example } from './examples/glass-label'
import source from './examples/glass-label.tsx?raw'
export default function GlassLabelPage({ dark }: { dark: boolean }) {
  return (
    <>
      <Preview title="磨砂标签" hint="glass-label" glass={dark ? 'dark' : 'light'} toggle={false}>
        {() => (
          <div aria-label="磨砂标签预览" className="label-preview">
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
    </>
  )
}
