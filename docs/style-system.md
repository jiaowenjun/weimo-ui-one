# 品牌主题与组件样式

[打开可交互预览](./theme-preview.html) · [主题源码](../registry/weimo/_internal/theme.css) · [回归测试](../tests/theme.test.mjs)

同一个应用可以在橙色、蓝色和橙蓝组合之间切换。浅色和深色独立控制，换品牌时保留阅读背景、文字层级和状态提示。预览可直接在浏览器打开，支持自定义两种颜色、复制主题 CSS 和查看对比度。示例笔记只在当前页内存中保存。

## 调研后的设计边界

借鉴 shadcn 的前景与背景成对管理、coss 的交互状态和 Dice 的跨用法测试。保留一份主题和每个组件自己的 CSS Module，品牌、明暗与交互三者独立。首批没有 Tailwind 编译前提、样式生成器、全局 Provider 或独立主题安装项。[设计依据](./component-library-research.md)

| 变化 | 修改位置 | 应保持稳定的部分 |
| --- | --- | --- |
| 换品牌或接入已有设计系统 | 应用作用域的 `data-wm-brand`、`--wm-brand`、`--wm-accent` | 组件源码、npm 依赖、安装名、数据和焦点 |
| 切换明暗 | 作用域 `data-wm-mode` | 品牌输入、组件结构与事件处理 |
| 调整选中、焦点、危险反馈 | 共享主题的语义角色，统一测对比度 | 使用方不必逐组件传色值 |
| 改按钮尺寸、标签缩进或热力图色阶 | 各自的 CSS Module | 其他成品的样式和共享主题文件 |

对使用方承诺的是品牌与明暗输入、公开的组件属性及 `className` 扩展点。内部 CSS Module 类名、Radix DOM 层级、计算中间值和私有文件路径都可能演进。局部调整写在宿主样式中，保留组件升级时的差异可读性。

## 迁移时的对照与例外

先固定旧组件的实际几何、色阶、状态、动效与宿主 CSS，再把局部规则迁入 CSS Modules。首轮对照使用相同字体、设备像素比、视口和盒模型，另在没有全局重置的宿主测量。每个稳定场景按浏览器独立比较，禁止用跨平台统一误差掩盖漂移。主题色、焦点、触摸目标和缺陷修正要记录新旧预期，单独检查动态效果和回调。

磨砂表面的验收顺序为显式 `data-wm-backdrop`、实际覆盖的可读媒体、普通 CSS 背景与渐变。读取失败要有可辨认的回退。分组只采样一次，滚动时合并重复工作，卸载清理监听。保留单项安装边界，按[迁移计划](./implementation-plan.md)记录体积与滚动开销。

## 选择品牌

| 设置 | 主色 | 辅助色 | 适用场景 |
| --- | --- | --- | --- |
| `orange-blue` | `#FF7926` | `#3264ED` | 推荐示例。橙色强调新建、编辑和提交，蓝色显示当前位置、焦点和活跃度 |
| `orange` | `#FF7926` | 跟随主色 | 在同一暖色系内用实色与浅底区分操作和选中 |
| `blue` | `#3264ED` | 跟随主色 | 以蓝色统一操作和导航 |
| `custom` | 宿主指定 | 默认跟随主色 | 适合应用自有品牌。仅传主色即可使用，也可独立设置辅助色 |

整站品牌优先设在 `html`，这样挂到 `body` 的弹层也能继承。下面是局部主题的纯导航示例，带弹层的局部主题见后文。

```tsx
<main data-wm-brand="orange-blue" data-wm-mode="auto">
  <TagTree label="笔记标签" nodes={tags} />
  <Button variant="solid">新建笔记</Button>
</main>
```

- `data-wm-brand` 可在运行时修改。未设置时继承外层品牌，最外层无设置时默认使用单色橙。
- `data-wm-mode` 接受 `light`、`dark` 或 `auto`。省略时沿用最近的 `data-wm-mode`，没有外层设置时组件默认浅色。需要跟随系统时设 `auto`。已有深色模式的宿主把状态同步到该属性。显式的默认值可避免 Vite 生产构建转换 `light-dark()` 后出现无效颜色，作用域限于组件自身。
- 主题作用域支持嵌套。品牌切换无需重新挂载组件、清空选中、重置草稿或创建 React Provider。持久化选择和服务端首屏属性由应用决定。

### 接入其他品牌

在应用自己的 CSS 中设置完整颜色值，升级组件时无需改动随组件安装的文件。可在 `data-wm-brand="custom"` 容器上粘贴预览页生成的配置。

```css
[data-wm-brand="custom"] {
  --wm-brand: #ff7926;
  --wm-accent: #3264ed;
}
```

始终使用不透明颜色，推荐 sRGB 十六进制。宿主已有变量时，可将 `--wm-brand` 设为 `var(--primary)`。如果宿主变量仅存 HSL 数字通道，应显式写 `hsl(var(--primary))`。默认不读取或覆盖 `--primary`、`--background`、`--radius`。

例如已有 shadcn 站点只想让一个工作区沿用现有品牌，可用应用自己的类显式桥接。宿主的 `--primary` 仍由原设计系统管理，确认它是可用的完整颜色值后再映射。新品牌可以一直使用 `custom`，无需修改交付文件。

```css
.notes[data-wm-brand="custom"] {
  --wm-brand: var(--primary);
  --wm-accent: var(--notes-highlight, var(--primary));
}
```

## 颜色如何落到组件

1. **品牌输入**。`--wm-brand` 和 `--wm-accent` 定义色相与彩度来源。插画和标识可以直接使用原色。亮橙色直接配白字容易看不清，品牌实色按钮使用更深的橙色。
2. **语义色**。主题文件在 `[data-wm-ui]` 根上重新计算角色。按 [CSS Color 5](https://www.w3.org/TR/css-color-5/) 使用相对 OKLCH 控制明度和彩度上限，用 `light-dark()` 切换明暗，用 `color-mix()` 生成悬停和选中底色。主按钮的背景和前景成对变化。
3. **组件局部样式**。CSS Modules 根据用途取用变量。组件不检查品牌名、不硬编码品牌色，不需要复制深色样式。特殊色阶留在自己的组件中。

| 用途 | CSS 变量（省略 `--wm-`） | 约定 |
| --- | --- | --- |
| 页面和卡片 | `canvas`、`surface`、`subtle`、`line` | 中性底色保持稳定。`line` 只作分隔，交互边界用 `control` |
| 正文与提示 | `text`、`muted` | 同层级内容使用同一文字色。不要靠降低透明度生成可读提示 |
| 主操作 | `action`、`on-action`、`action-hover`、`action-pressed`、`action-ink` | 实心按钮用成对前景和背景，编辑等文字操作用 `action-ink` |
| 菜单高亮 | `selected`、`selected-ink` | 菜单高亮项使用品牌辅助色与焦点轮廓 |
| 标签树 | `tree-selected`、`tree-hover`、`tree-ink`、`tree-muted` | 沿用 TagTree 的单层圆角底色与正文色，当前标签使用 `aria-current`。键盘焦点独立显示 |
| 键盘与输入 | `focus`、`control` | 键盘焦点使用 2px 外环和 3px 间隔。选中状态不能代替焦点 |
| 统计图 | `data` | 活跃度用同一色相，零值用 `subtle`，其余四档用 `data` 与 `surface` 按 23%、46%、72%、100% 混合。提供日期和数值文本 |
| 状态反馈 | `success`、`info`、`warning`、`danger` | 状态色只随明暗变化。搭配图标或明确文字，删除、失败始终保留危险语义 |

### 排版、尺寸和动效

采用宿主字体，正文继承宿主基准大小。推荐辅助文字 0.8125rem、控件 0.875rem、小标题 1rem，正文行高 1.6。计数使用等宽数字，标签变更时减少跳动。

- 以 4px 为排版步长，`gap` 默认 8px。控件、卡片和大容器对应 `radius-sm/md/lg`，默认 8、12、18px。尺寸随根字号缩放。
- `control-height` 默认 40px，触摸设备操作目标至少 44px。图标尺寸与点击范围分开处理。
- `fast` 为 120ms，适合悬停反馈。`motion` 为 190ms，适合标签收展和弹层。使用 `ease` 统一过渡。减少动态效果时两者归零，避免依赖动画结束事件才提交状态。
- 磨砂组件使用不透明中性色作为回退。图片、视频等背景上的对比度要单独测量。强制颜色模式保留系统焦点、边框和选中提示。

## 组件状态与宿主隔离

- `@layer weimo.theme` 只提供低优先级的变量和颜色模式，使用 `:where()` 控制选择器权重。局部 CSS Module 负责可见样式，显式声明必要的布局、字体继承和控件外观。禁用全局 `*`、`body`、`button` 重置及对宿主 `.dark` 的强制修改。演示页的页面 CSS 不参与交付。
- 优先让 `:focus-visible`、`:disabled`、`aria-current`、`aria-expanded` 等真实状态驱动样式。额外的尺寸、外观、加载标识使用组件自己的数据属性。第三方 `data-state` 只在局部样式内消费，避免依赖宿主元素相邻顺序或多层子选择器。
- 悬停只在有相应能力的设备启用。禁用或加载时不显示可点击反馈。选中、聚焦、危险操作可以同时存在，焦点环不能被选中背景或动效遮盖。布局采用逻辑方向属性，验证长标题、窄容器和文字放大。
- 控制共享主题的体积。仅单个组件使用的变量先留在它的 CSS Module 内。增加共享角色时必须说明语义、使用点、明暗取值和前景对比测试。共享变量的新增与改名策略见下文。

## 组件接入与分发

`registry/weimo/_internal/theme.css` 是唯一共享主题文件。每个可独立安装的入口都显式引入它并在最外层标记 `data-wm-ui=""`，视觉细节仍由自己的 CSS Module 负责。

[按钮入口](../registry/weimo/button.tsx)和[按钮样式](../registry/weimo/button.module.css)展示了完整实现。主题只在 `weimo.theme` 层和专用属性选择器中生效，无全局 reset。每个 shadcn 安装项列出同一文件和目标 `@components/weimo/_internal/theme.css`，构建时比较内容。没有主题安装命令或额外安装项。

### 按钮与 weimo-ui-core 的对照

以 Core 的按钮和胶囊按钮页面为参照，在相同浏览器、16px 根字号和桌面指针下测量。数值来自最终构建页面，文字宽度随宿主字体变化。见[实际用法](./source-architecture.md#2-button-的用户边界)和[浏览器回归测试](../tests/components/button.test.ts)。

| 用法 | 调整前 | 当前与 Core 对齐的效果 |
| --- | --- | --- |
| 文本 | 40px 品牌底色，字重 600 | 默认高 34px、圆角 8px、14px 字号、字重 560。普通按钮中性描边，幽灵文本按钮保留卡片底色并隐藏描边 |
| 幽灵图标 | 48、40、32px，使用品牌色 | `md`、`sm`、`xs` 分别为 44、28、16px，图标为 20、16、13px。默认透明，悬停出现圆形底色，`aria-pressed` 表达选中 |
| 磨砂与分组 | 12px 模糊，每个按钮有底色和边框 | 14px 模糊，明亮背景用投影，深色背景用浅色前景和描边。同组只有一层磨砂，单项悬停高亮向内收 |
| 操作反馈 | 主要改变背景色 | 按下放大到 1.05 倍，图标提示打开时放大到 1.02 倍。支持键盘聚焦、Esc 关闭提示和禁用状态 |
| 胶囊 | 40px 高，主操作和叉号之间有分隔线 | 27px 高、13px 字号。普通胶囊的底色止于 1px 透明边框内侧。默认井号前缀，可隐藏或自定义。支持磨砂、后缀收起、独立移除和长短标签过渡 |

保留的 Weimo One 约定包括单一安装名 `button`、显式 `variant="solid"` 品牌主操作、2px 焦点环加 3px 间隔和触摸设备至少 44px 的操作目标。移除操作使用与主按钮并列的原生按钮，支持独立 Tab 聚焦。减少动态效果时取消过渡。

### 磨砂底图与降级

将 `data-wm-backdrop="dark"` 或 `"light"` 写在按钮或容器上可显式指定底图。没有提示时，按钮会先看中心点下方实际命中的图层，遇到可读取的图片、Canvas 或视频时，在中心及四个内侧点采样，合并成一次像素回读。普通背景和渐变按可识别的 CSS 颜色估算。跨域拒绝像素读取时使用不透明底色，切回可读图片后恢复磨砂。没有模糊支持、要求减少透明度或启用强制颜色时保留原有回退。

同组共享采样。滚动与媒体事件合并到动画帧，取消磨砂或卸载时释放监听。没有逐帧轮询，Canvas 只重绘像素而没有布局或滚动变化时不会自动触发。对于不参与命中测试的背景、CSS 背景图、复杂裁切或快速变化的内容，建议显式设置底图明暗。视频分支尚未完成真实播放验证。[实测与限制](./migration-baseline.md)

### 弹层继承规则

整站品牌下默认使用文档挂载点。局部主题下，给 `TagTree` 传 `portalContainer`，内部传给 [Radix Dropdown Menu Portal](https://www.radix-ui.com/primitives/docs/components/dropdown-menu)。容器属于同一品牌区域，放在滚动面板外，避免菜单被面板裁切。弹层内容也标记 `data-wm-ui`。主题依赖 DOM 继承，打开时不复制颜色快照。

```tsx
import { useState } from "react"
import { TagTree, type TagTreeProps } from "@/components/weimo/tree"

export function NotesPane(props: TagTreeProps) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null)
  return (
    <section data-wm-brand="orange-blue" data-wm-mode="auto">
      <div style={{ overflow: "auto", maxHeight: "24rem" }}>
        <TagTree {...props} portalContainer={container} />
      </div>
      <div ref={setContainer} />
    </section>
  )
}
```

省略 `portalContainer` 意味着使用默认挂载点，显式 `null` 意味着局部容器仍未就绪。若主题区本身有裁切或创建了受限的层叠上下文，应用应把挂载点移到更高的未裁切位置，同步声明该区域的品牌和明暗输入。对话框里的菜单优先留在对话框所允许的交互范围内。还要验证父弹层关闭时的焦点交接。

### 共享主题如何升级

1. 同一发布版本内，所有项中的 `_internal/theme.css` 都来自单一源文件，目标和内容一致。组合、倒序、重复安装不得改写全局 CSS，构建时检查实际生效的主题声明。
2. 新增角色先提供兼容已有语义的回退值。例如新增 `--wm-menu-focus` 时，菜单使用点先写 `var(--wm-menu-focus, var(--wm-focus))`。若没有语义正确的回退，明确要求成组升级。改名时在新主题里暂留旧变量到新变量的单向别名，并在移除前公告。
3. 同时验证旧组件配新主题、新组件配旧主题以及用户修改后的差异提示。合并冲突时保留宿主自定义，不能静默覆盖。具体流程见[安装与升级](./registry-delivery.md)。

## 验收与限制

以 [WCAG 2.2 普通文字对比度](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) 和[非文本对比度](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)为检查依据。普通文字至少 4.5∶1，有意义的控件边界与焦点指示至少 3∶1。使用未四舍五入的数值判断。

| 预设 | 浅色主按钮 | 深色主按钮 | 浅色选中项 | 深色选中项 |
| --- | ---: | ---: | ---: | ---: |
| 橙蓝 | 5.30 | 8.38 | 6.90 | 8.83 |
| 橙色 | 5.30 | 8.38 | 7.40 | 7.52 |
| 蓝色 | 5.13 | 8.60 | 6.90 | 8.83 |

Chrome 和 Playwright WebKit 测得以上结果。六种组合下，焦点环与选中底色最低为 4.54∶1。已测试预设、系统外观、自定义颜色、嵌套主题、减少动态效果及 320–1440px 范围内五种视口。开发环境需提供 `playwright` 及其 Chromium、WebKit 浏览器。在仓库根目录运行 `node --test tests/theme.test.mjs` 可复核，使用本机 Chrome 时可设置 `CHROME_CHANNEL=chrome`。这些测试依赖不随组件安装。

[三类临时宿主的实测](./technology-decision.md)还覆盖了真实 Radix 菜单在局部主题中切换品牌、明暗和 Esc 回焦。切换中树与菜单前景一致，外层按钮样式不变。该结果来自安装样例，预览页本身仍使用原生控件。

当前目标为支持相对 OKLCH、`color-mix()` 和 `light-dark()` 的现代浏览器。预览中的对比度提示只涵盖主按钮和选中项。自定义颜色、透明背景、嵌套弹层、强制颜色和辅助技术仍需按成品复核。正式组件尚未发布。

## 标签树与应用字号

[阶段 3 对照](./stage-3.md)固定了标签树的中性灰阶。浅色和深色的选中行分别使用 #f1f0ee、#262626，圆角 8px。左侧不加色条。树的图标、箭头和计数使用 #636363、#a3a3a3，引导线为 #e0e0e0、#474747。品牌切换继续作用于焦点与菜单状态。灰阶只在树的 CSS Module 内声明。

字号默认 1rem。宿主若有独立的导航字号，可在容器上设置 `--wm-tree-font-size: var(--font-size-base)`。Biji 由此沿用 15px，桌面行高保持 40px，模拟触摸目标为 44px。菜单可用宽高在 Radix 尚未计算时回退到视口内，局部主题与弹层规则不变。
