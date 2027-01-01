# 源码架构与首批组件契约

设计目标是让用户复制到应用的源码能独立阅读、修改和测试。每项功能只维护一份实现。采用 [One 渐进迁移](./core-migration-assessment.md)。分批提取老组件的成熟算法、局部样式和测试。交付源码禁止引用旧工程、旧生成器、文档站或宿主私有工具。普通开发、构建和验收无需检出其他仓库。

## 1. 从安装结果反推目录

使用单一私有 pnpm 工程和锁文件。以下入口均可从本地文档站独立安装。

```text
weimo-ui-one/
  registry.json                       正式发布清单
  registry/weimo/                     开发、演示和交付共用
    button.tsx
    button.module.css
    slider.tsx
    slider.module.css
    switch.tsx
    switch.module.css
    toolbar.tsx
    toolbar.module.css
    menu.tsx
    menu.module.css
    dialog.tsx
    dialog.module.css
    card.tsx
    card.module.css
    glass-label.tsx
    glass-label.module.css
    animated-number.tsx
    animated-number.module.css
    notice.tsx
    notice.module.css
    sidebar.tsx
    sidebar.module.css
    tree.tsx
    tree.module.css
    breadcrumb.tsx
    breadcrumb.module.css
    _internal/
      theme.css                       全部成品共享
      glass.ts                       按钮、标签与通知的私有底图采样
      glass.module.css               磨砂胶囊材质
      tree-state.ts                   标签树纯计算
      tag-actions.tsx                  可选行内操作与 Radix 菜单
  site/                               Vite 使用指南与案例
  tests/
    components/                       状态、类型、交互与可访问性
    consumer/                         仓库外临时宿主和真实 CLI 测试
    upgrade.test.ts                   交叉安装、手改保护与宿主 Git 回退
    release.test.ts                   版本路径、缓存、推荐切换与部署复装
  scripts/                            清单核验、依赖核对、快照构建
    trials/                           可选的应用基准及生产页面对照
```

交付树与目标目录一一对应。由 CLI 把 `registry/weimo/` 下选中的文件写入 `@components/weimo/`。源码里的相对引用原样成立。构建输出进入独立的临时发布目录，永远不参与源代码导入。具体文件声明见[安装与升级](./registry-delivery.md)。

| 位置 | 负责什么 | 不应依赖什么 |
| --- | --- | --- |
| `button.tsx`、`tree.tsx`、`breadcrumb.tsx`、`slider.tsx`、`switch.tsx`、`toolbar.tsx`、`menu.tsx`、`dialog.tsx`、`card.tsx`、`glass-label.tsx`、`animated-number.tsx`、`notice.tsx`、`sidebar.tsx` | 用户 API、语义 DOM、交互组合、受控与非受控状态 | 站点、旧项目、其他成品的内部路径、宿主工具别名 |
| `_internal/tree-state.ts` | 索引、祖先、展开决策及选择意图的纯计算 | React 运行时、DOM、菜单库、网络 |
| `_internal/tag-actions.tsx` | 菜单原语、动作展示、焦点恢复、Portal 目标 | 树组件本身、业务权限、路由、存储 |
| `_internal/glass.ts` | 合并采样、判断底图明暗、释放媒体监听 | 任一成品的状态和布局 |
| CSS Module | 组件布局、状态选择器、响应式细节 | 其他成品类名、宿主 DOM 顺序、品牌名 |
| `_internal/theme.css` | 共享语义变量、明暗和系统偏好 | 具体组件布局、全局重置 |
| 站点和测试 | 引入真实成品，复现用户任务 | 另一份示例实现、生产环境反向导入 |

**依赖方向**为入口到私有实现，再到外部包。样例与测试反向消费入口。没有整库 `index.ts`、公开的 hooks 或 Provider。需要在入口和私有模块共享类型时，由较底层的模块定义最小结构，在公开入口显式导出承诺给用户的类型。避免为了读取 `TagTreeProps` 让私有模块反向导入 `tree.tsx`。

### 文档站如何消费公开 API

详情页在预览和示例之后使用 [Api](../site/Api.tsx) 声明属性说明，属性名直接受公开 Props 约束。[站点回归](../tests/site.test.ts)逐项检查组件名、导出的类型和本库定义的属性，包括共享选项。继承的原生属性按常见用法说明。安装文件数和直接依赖取自同一份 `registry.json`。

[示例](../site/examples/)默认导出可直接挂载的页面组件，通过具名导入引用成品。站点只替换示例里的导入目录，不改写应用逻辑。[独立宿主测试](../tests/examples.test.ts)从页面取得代码，检验替换路径、默认导出、单装边界和双浏览器挂载。示例和 API 面板均不进入安装清单。

### 迁入一个入口

1. 先固定原版本、应用版本、操作输入与结果。记录每项行为的处理方式和依据。受控展开等已知缺陷保留旧观察值作为反例，期望值按新契约另列。
2. 以一个用户任务为单位审查依赖，允许一次性提取逻辑、交互用例和样式。记录来源版本、原路径、修改及许可，需随源码交付的声明进入对应文件。迁入后由 One 独立维护，不建立跨仓库链接、持续同步脚本或旧包兼容导出。
3. 先确认视觉与行为，再独立评估改变 DOM、底层原语或品牌映射。仅当旧实现与新契约冲突或无法独立提取时，按同一组测试局部重写。
4. `tests/migration/` 存放基准、回归用例和临时安装样例。只在显式采集时读取外部输入，普通验证读取审核过的结果。滑块转为正式入口后，原版对照直接通过正式 Registry 实装。未验收样例继续隔离。

### 文件何时值得拆分

- 简单组件从一个 TSX 与一个 CSS Module 开始。布局和变体变化不增加 Registry 项。需要独立单测的算法、可选重依赖或有清理责任的异步行为可以单独成文件。
- 相同外观先共享语义变量。两个成品确需一起演进的行为才抽成私有模块。抽取后，所有使用它的安装项都要列出该文件，单项安装不假设其他入口已存在。
- `site-shell` 复用完整的 `sidebar`、`button`、`glass-label`，单装时一并交付，合装写入同一路径。组合入口只允许引用已登记且完整的成品。构建校验依赖方向、文件可达性和原始类型。顶栏与主题逻辑归入私有 `_internal/site`，仅接收插槽，不能反向引用成品。
- 每次改共享文件，用正式清单反查受影响的项，复验单装、组合和跨版本。工具只做验证，避免再造一套编译器或第二份依赖清单。

## 2. Button 的用户边界

一个 `button` 入口容纳文字、图标和胶囊三种用法。保留原生按钮事件、`ref`、`disabled`、表单行为和 `className`。默认 `type="button"`，显式传入 `submit` 才提交。图标和尺寸是用法与外观维度，不提供独立安装名。

从 `@/components/weimo/button` 导入 `Button` 与类型 `ButtonProps`。已安装的组件不依赖文档站。站点使用自己的图标和控件来演示不同组合。

| 选项 | 可选值与用途 |
| --- | --- |
| `shape` | 默认 `default`。纯图标用 `icon`，胶囊用 `pill` |
| `variant` | `default` 为中性描边文字、透明图标或普通胶囊。`transparent` 提供幽灵外观，`glass` 为磨砂，`solid` 为品牌主操作 |
| `tooltip` | 可选文字提示。鼠标停留或键盘聚焦时显示，Esc 关闭。图标仍需要可访问名称 |
| `bordered` | 磨砂按钮在暗背景上默认有描边，传 `false` 隐藏 |
| `prefixIcon`、`suffixIcon` | 胶囊默认使用井号前缀，传 `null` 隐藏。后缀可自定义图标，有移除操作时替换默认叉号。图标内不要嵌套按钮 |
| `suffixCollapsed`、`animateWidth` | 前者收起胶囊后缀，并将收起的操作移出键盘焦点序列。后者启用标签宽度过渡 |
| `size` | `xs`、`sm`、`md`、`lg`，默认 `md`。胶囊使用固定的小字号。触摸环境下增大最小点击区域 |
| `onRemove` 与 `removeLabel` | 仅 `pill` 模式可用，两者同时提供。回调接收移除按钮的原生 React 点击事件。是否移除由使用方管理 |
| 原生属性 | 作用于主按钮，包括 `ref`、`className`、`onClick` 和表单属性。`disabled` 同时禁用主操作和移除 |

- 纯图标用法必须提供 `aria-label` 或 `aria-labelledby`，类型测试拒绝二者都缺失的明确图标模式，渲染测试核对最终可访问名称。任意 `ReactNode` 的可读性还需运行时检查。
- 胶囊有独立移除动作时用并列的原生按钮，主按钮和移除按钮各有名称、焦点和事件。禁止按钮嵌套。透明、磨砂和实色外观共用交互契约。
- 引入加载态时保留原内容宽度和名称，阻止重复触发，并验证禁用、焦点和读屏反馈。无默认图标包、Spinner 安装项或多态渲染接口。
- 测试的反例包括表单中误提交、图标没有名称、移除误触主操作、禁用时键盘重复触发、宿主已有同名 Button。

### 磨砂按钮组

用一个带可访问名称的容器包住相邻图标按钮。`data-wm-button-group` 让同组按钮共用磨砂、描边与投影。每个按钮仍独立接收点击、键盘焦点和 `disabled`。图标由应用提供。

```tsx
import { Button } from "@/components/weimo/button"

export function PageControls({ back, next }: { back: () => void; next: () => void }) {
  return (
    <span role="group" aria-label="翻页" data-wm-button-group="">
      <Button shape="icon" variant="glass" aria-label="上一页" tooltip="上一页" onClick={back}>
        <span aria-hidden="true">←</span>
      </Button>
      <Button shape="icon" variant="glass" aria-label="下一页" tooltip="下一页" onClick={next}>
        <span aria-hidden="true">→</span>
      </Button>
    </span>
  )
}
```

详见[原版样式与交互对照](./style-system.md#按钮与-weimo-ui-core-的对照)。

## 3. TagTree 的用户边界

`tree` 专用于 `weimo-ui-tagtree` 的标签导航与筛选。运行时仅导出 `TagTree`，公开类型仅 `TagNode` 和 `TagTreeProps`。行、箭头、计数、菜单、状态算法及样式均为实现细节。用有名称的嵌套列表和并列按钮表达选择、展开、菜单，遵循[折叠交互规范](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)，无需通用树引擎。

### 公开类型

```tsx
import type { ReactNode } from "react"

export type TagNode = {
  tag: string
  label?: string
  icon?: ReactNode
  itemCount?: number
  children?: readonly TagNode[]
  menuEnabled?: boolean
}

export type TagTreeProps = {
  label: string
  nodes: readonly TagNode[]
  emptyLabel?: ReactNode
  defaultIcon?: ReactNode
  accordion?: boolean
  selectedTag?: string | null
  defaultSelectedTag?: string
  onSelect?: (tag: string, node: TagNode) => void
  expandedTags?: readonly string[]
  defaultExpandedTags?: readonly string[]
  onExpandedTagsChange?: (tags: readonly string[]) => void
  portalContainer?: HTMLElement | null
  onMenuAction?: (action: "rename" | "delete", tag: string) => void
  extraActions?: (node: TagNode) => readonly {
    key: string
    label: string
    onAction: (tag: string) => void
  }[]
}
```

### 状态和事件

保持两份独立状态，即选中值和**显式**展开集合。每一份分别支持受控和非受控。`undefined` 表示该维度由组件管理，`selectedTag={null}` 明确清空当前选择。`default…` 只用于首次初始化。用户触发事件时计算下一步并调用回调，受控维度以应用回传值为准，渲染和接收新数据不反向触发选择回调。

| 场景 | 规则与验收 |
| --- | --- |
| 数据输入 | `tag` 是非空且全树唯一的完整值。按 `children` 建父子索引，路径分隔符不推导层级。缺少 `label` 时显示末段。开发检查指出重复值及其位置 |
| 文字选择 | 每次激活都通知应用。未展开的父项同时打开，再次激活已选父项切换展开。重复点击叶子仍可由宿主取消筛选。箭头只改变展开 |
| 同级互斥 | 默认只移除同一父级下其他分支的显式展开值，保留其后代记录。`accordion={false}` 允许并行打开。有效展开集合等于显式展开项与当前选中项祖先的并集 |
| 祖先保护 | 选中祖先必须保持可见，优先于互斥规则。受保护的展开按钮说明不可收起，并阻止无效动作。展开回调只返回显式集合，取消选择后移除临时保护 |
| 数据变化 | 暂时找不到受控选中值时不误选首项，不擅自清空宿主状态。数据回来后按完整值恢复定位。重命名、删除后的路径、权限、选中和展开重映射由应用处理 |
| 内容与动效 | 可选图标、缩进引导线、当前项高亮、右对齐计数。`0` 要显示，缺省不显示。分支收起时内容立即退出焦点顺序，动画只影响呈现 |
| 菜单 | `onMenuAction` 打开重命名与删除能力，`extraActions` 可单独提供或追加操作。无可用动作时不留空位，`menuEnabled: false` 禁止该行所有菜单。菜单动作不改变选择 |
| 键盘与焦点 | 当前标签用 `aria-current`，展开按钮用 `aria-expanded`。Tab 到达独立操作，Enter 或空格激活，Esc 退出菜单并回焦。触发项消失时移到最近的可见父项或相邻项，空树回到有名称的容器 |

**状态推演。** 假设选中 `写作/日记`，显式展开 `阅读`。保护规则让 `写作` 也保持展开，回调中仍只有 `阅读`。用户清空选择后 `写作` 自动收起。该行为只需从当前输入派生，避免两个 effect 反复改写展开值。

### 按使用场景加载菜单

把 `import("./_internal/tag-actions")` 放入延迟调用的加载函数，导入路径保持字面量。树内仅在可见行首次需要操作时调用，避免模块求值时提前发请求。纯导航不请求菜单代码。数据与按钮仍同步渲染，避免加载菜单时整棵树显示占位。`tree` 始终包含对应源码和 npm 依赖，用户没有额外安装步骤。

1. 以整棵树为单位复用模块加载结果。条件成立时开始预载，避免为每行建立请求或等到首次点击才加载。成功后使用同一私有菜单实现。
2. 加载中保留操作位且不可误触。加载函数必须显式处理导入失败，不能只依赖 `Suspense` 的等待占位。失败时保留导航、计数和选择，按树显示一次可访问提示，说明如何恢复。不得自动刷新应用。组件卸载、动作权限撤销或节点已移除后不得操作旧节点。
3. 将实际首次可操作耗时、失败恢复、额外请求和首屏 JS 与静态导入版本比较。不能稳定恢复或收益在真实页面上消失时，退回静态导入。两种方式的使用方 API 和分发清单相同。详见[加载实验](./technology-decision.md)。

`portalContainer` 只为局部主题或裁切场景提供。省略时使用默认文档挂载点，传节点时挂到该节点，显式传 `null` 表示容器尚未就绪，此时不把弹层临时挂到 `body`。详见[弹层与主题](./style-system.md)。

### 试接中的权限与焦点

宿主把访问权限转换成允许的操作。只有重命名权限的用户只通过 `extraActions` 提供重命名。两种内置操作均可用时才设置 `onMenuAction`。没有操作的行通过 `menuEnabled: false` 关闭菜单。界面的可见性不能代替应用对写入动作的权限校验。

在侧栏抽屉中，菜单挂载点留在抽屉内的非滚动区域。树和面包屑仅在菜单处理 Esc 时阻止事件继续传播，保留菜单原有关闭与回焦。下一次 Esc 交由宿主处理。菜单关闭后若目标已被删除，树按原焦点契约寻找最近的可用行。同页多个面包屑用 `label` 指明各自导航范围。见[实际宿主复验](./stage-3.md)。

### 两组用户场景与后续联动

- **Biji 标签管理**。两组同名「日记」返回各自完整路径，选中祖先展开、分支恢复、零计数、「未标签」禁用菜单、受控重命名和删除后回焦。
- **Douban 分面筛选**。实际层级、显示名与路径段数不同。切换分类或重复点击可清除筛选，无行内操作，不从展示文字反推业务值。
- **与面包屑联动**。`breadcrumb` 独立接收当前标签并返回完整前缀，普通标签按 `/` 分段，复杂筛选显式传入 `tag` 与 `label` 组成的层级。共享状态放在使用方。单装其中任意一个都不要求另一个存在。

## 4. TagBreadcrumb 的用户边界

`breadcrumb` 公开 `TagBreadcrumb` 和 `TagBreadcrumbProps`。`tag` 与 `items` 二选一。`tag` 按斜杠分段，沿用 TagBread 的空段过滤与首尾空白处理，依次生成完整前缀。值本身包含特殊分隔符或实际层级不同时，传入与路径顺序一致的 `items`，每项提供唯一的 `tag` 和显示用的 `label`。当前项标记 `aria-current="page"`。空路径不显示导航。

`maxVisible` 默认为 4，最少显示首尾两级。超出限制时将中间层级放进菜单。上级按钮和省略菜单都向 `onSelect` 回传完整值，由宿主更新路径。省略回调时仅展示路径。`label` 定义导航的可访问名称，`prefix`、`separator` 自定义前缀和分隔符。局部换肤的 `portalContainer` 语义与树一致。面包屑直接引入 Radix 菜单，单装无需树的私有状态与操作文件。见[独立示例](../site/examples/levels.tsx)和[联动示例](../site/examples/linked.tsx)。

## 5. Core 控件

[Slider](../registry/weimo/slider.tsx) 和 [Switch](../registry/weimo/switch.tsx) 均为受控组件。`ariaLabel` 是稳定的可访问名称。`name`、`form` 和 `disabled` 交给原生表单控件。回调只报告意图，展示值由宿主回传。

- 滑块的 `min`、`max` 和 `value` 是数值，`onValueChange` 返回数值。步长从下界开始，默认 1。未对齐时取最近的有效档位，最后一档不超过上界。上下界相同或反向时固定为下界并禁用。
- 开关的 `checked` 与 `onCheckedChange` 使用布尔值。`labelOn`、`labelOff` 是可选的状态提示，点击文字保持原状态。`value` 只用于选中时的表单值。`required` 使用原生校验，重置由宿主 `onReset` 更新受控值。

[Toolbar](../registry/weimo/toolbar.tsx) 要求提供 `aria-label`。根节点为横向工具栏，`ref` 指向根 div。沿用 `leftSlot`、`centerSlot`、`rightSlot`，保留 `className`、`frameClassName` 和三个 `*SlotClassName`。应用负责操作内容、路由与权限。放入相对定位的容器时默认浮在顶部，普通布局可通过自有类改成静态定位。

- 在当前工具栏的可见可用 `button` 和 `a[href]` 之间保留一个 Tab 停靠点。左右键循环，RTL 反转方向，Home / End 直达首尾。内部工具栏、输入框和滑块自己处理按键。
- 聚焦操作移除或禁用时，优先选择同一位置的下一项，末项消失则退到前一项。焦点在外部时不抢焦点。卸载时断开观察并还原原先的 tabindex。
- 空白区域默认让下层接收指针事件。内容超过可用宽度时本栏横向滚动，键盘切换会将目标带入视口。独立安装可直接放原生操作。[文档站](../site/ToolbarPage.tsx)另用 `button` 演示磨砂效果，预览标题使用独立的 `glass-label`。

## 6. 弹层

### 操作菜单

[Menu](../registry/weimo/menu.tsx) 只导出 `Menu`、`MenuProps` 和 `MenuItem`。调用方传入 `ariaLabel` 与 `items`，为每个条目提供稳定且在菜单内唯一的 `key`。`trigger` 接受能透传属性和 ref 的单个按钮。无定制时使用内置图标，空列表或挂载点未就绪时禁用触发器。`open` 与 `onOpenChange` 支持受控开合。

- 普通命令在 `onSelect` 中执行。`type: 'link'` 生成原生链接，`shortcut` 只展示按键提示。`variant: 'destructive'` 标记危险操作，权限判断由应用负责。
- `group`、`separator` 和 `sub` 表示分组、分隔线与子菜单。采用同一个 `portalContainer`。Esc 在子菜单只返回上一级，主菜单关闭后还焦触发器。点击外部可交给外部目标接管焦点。
- `checkbox` 可用 `checked`、`defaultChecked` 及 `onCheckedChange`。连续的 `radio` 项组成一组，排序值由菜单上的 `radioGroupProps` 统一管理。选择类操作默认保持打开，`closeOnClick` 可单独改变。示例见[笔记命令](../site/examples/menu.tsx)。

### 操作对话框

[Dialog](../registry/weimo/dialog.tsx) 只导出 `Dialog` 和 `DialogProps`。保留居中标题、右上操作区和可选底栏。使用 `title`、`description` 与 `children` 提供内容。插槽沿用 `toolbarRightSlot`、`bottomBarLeftSlot` 与 `bottomBarRightSlot`。关闭按钮可用 `closeLabel` 命名，使用 `showCloseButton={false}` 时请提供明确的退出操作。入口不依赖工具栏、菜单或按钮成品。

- 通过 `trigger` 传入支持 ref 和按钮属性的单一元素，或用 `open`、`onOpenChange` 从宿主控制。省略 `open` 时支持 `defaultOpen`。局部容器未就绪时传 `portalContainer={null}`。Radix 负责模态焦点范围和触发器回焦。没有内置触发器时尝试回到打开前的活动元素。
- [编辑标题](../site/examples/dialog.tsx)使用内置表单。提供 `onSubmit` 时无需在内容中嵌套 form。原生约束通过后组件传入 `FormData`，同一轮请求未完成时锁定再次提交、内置关闭、Esc 和外部点击。业务拒绝应抛出异常或返回 rejected Promise。失败只展示调用方可控的提示。保存成功请求关闭，最终状态由受控宿主决定。
- 宿主仍可通过受控状态主动关闭，包括自定义取消操作。关闭或卸载使上轮提交失效，避免旧响应关闭新打开的面板。实际网络请求的取消、写入权限和幂等性由应用负责。只需要组合布局时不传 `onSubmit`，可使用宿主自己的表单。

## 7. 展示组件

### 内容卡片

[Card](../registry/weimo/card.tsx) 沿用 BaseCard 的 title、actionSlot、meta、metaCollapsible 与 footerSlot。折叠状态可以用 defaultMetaExpanded 初始化，或由 metaExpanded 和 onMetaExpandedChange 控制。空字符串、布尔值、null 和 undefined 不留分区，数值零正常显示。折叠时通过 inert 阻止内部链接继续获得焦点，保留网格过渡。

### 磨砂标签

[GlassLabel](../registry/weimo/glass-label.tsx) 使用非交互 span，尺寸为 sm 或 lg。与按钮共享私有采样函数，自动处理纯色、渐变和可读媒体。已知底色可在祖先指定 data-wm-backdrop 为 light 或 dark。不可读取的跨域图与 CSS 背景图退回实色。

### 滚动数字

[AnimatedNumber](../registry/weimo/animated-number.tsx) 继承行内排版，启用等宽数字。默认按整数显示，格式化函数只改变文本，计算保留小数。value 是目标，animateOnMount 决定入场是否从零开始。duration 和 easing 在每次改值时读取，内联回调换引用不会重启动画。减少动态、无效时长或非有限端点直接到达目标，并在卸载时移除监听和动画帧。

### 顶栏通知

[Notice](../registry/weimo/notice.tsx) 保留由宿主提供内容的用法。将组件常驻在顶栏中，`children` 置空后保留旧内容播放 260ms 退场。传 `duration` 时由 `onDismissed` 清空内容。省略时维持显示，如[常驻错误](../site/examples/notice.tsx)。默认使用 `role="status"` 和原子播报，紧急错误可以改用 `role="alert"`。传入 `progress` 后在文字后面附加私有进度环，数值范围为 0 到 100。默认满环后显示对勾，任务需要额外确认时可先传 `done={false}`。进度环对读屏隐藏，请在内容中提供加载与完成文案。

## 8. 侧边栏

[Sidebar](../registry/weimo/sidebar.tsx) 与 `SidebarProps` 是仅有的导出。Core 的 `SideBar` 改名为 `Sidebar`。宽度达到 700px 后渲染常驻的 `aside`，左边距为 `max(30px, (100% - 1014px) / 2)`。宿主安排正文和窄屏入口，见[文档站](../site/main.tsx)。`drawerOnly` 适合任何宽度都临时打开的辅助面板。

- `open` 默认为 false。关闭按钮、点遮罩、Esc、左滑或带着打开状态进入宽屏都会请求 `onClose`，宿主可以拒绝。宽屏只对同一次请求通知一次。传 `showCloseButton` 启用内置按钮，`closeButtonLabel` 指定其名称，`drawerAction` 优先。标题与业务导航由宿主提供。
- 断点切换时，移动同一个挂载节点，保留子组件状态、未受控输入和面板滚动位置。打开抽屉时记录焦点，退场结束才解除模态。触发器消失或点按没有取得焦点时可用 `returnFocusRef` 指定后备目标。输入控件、滑块、选区与 `data-wm-no-swipe` 区域不触发左滑关闭。
- 菜单浮层挂到 `portalRef` 指向的节点，避开面板的滚动裁切。以下片段取自[组合安装回归](../tests/release.test.ts)，在已安装 `menu` 的组件中使用。

```tsx
import { useState } from "react"
import { Menu } from "@/components/weimo/menu"
import { Sidebar } from "@/components/weimo/sidebar"

export function Library() {
  const [open, setOpen] = useState(false)
  const [portal, setPortal] = useState<HTMLDivElement | null>(null)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>打开资料</button>
      <Sidebar ariaLabel="资料" open={open} onClose={() => setOpen(false)}
        drawerOnly showCloseButton portalRef={setPortal}>
        <Menu ariaLabel="资料操作" portalContainer={portal}
          items={[{ key: "pin", label: "置顶资料" }]} />
      </Sidebar>
    </>
  )
}
```

## 9. 后续成品沿用的边界

| 场景 | 留在组件内 | 留给应用 | 必须先验证的风险 |
| --- | --- | --- | --- |
| 对话框与侧栏 | Esc、焦点、嵌套弹层、断点变化 | 打开意图、提交结果与路由 | 触摸外部关闭、切换断点、触发器消失和滚动恢复 |
| 图片上传与查看 | 文件身份、预览 URL 生命周期、请求代次、取消与重试 | 上传函数、权限、持久化位置 | 旧响应晚到、卸载释放、同名文件及超长名称 |
| 内容读写 | WDF 读取、明确的格式转换、编辑会话与草稿 | 请求与持久化、业务校验 | 只读隔离、格式往返、中文输入法、撤销、保存失败和取消 |

复杂交互先以黑盒场景定义行为，再选需要的状态工具。没有跨组件同步需求时，状态留在组件实例中。只有发生可测量的性能瓶颈，才引入外部 store 或细粒度订阅。

### 图片组件边界

`image-viewer` 包含展示模式、原图弹层与拖动状态，组合完整的按钮、菜单和对话框。缺省以图片固有比例展示。直接提供 `displayMode` 时作为可平移的内嵌视图，不再创建下一层详情弹窗。

`image-uploader` 复用查看器。私有 `image-file` 负责文件提取、图片解码和按 File 区分的尺寸缓存，控制器负责取消过期读取和上传。只有当前提交可以通知宿主。清除和外部换图同时使旧请求失效。外部工具栏可继续通过 `onActionsChange` 获取操作，无需单装内部按钮。组件不决定上传地址、鉴权或存储策略。

`image-cutout` 的输入为图片地址和两个数值参数。私有的 `image-pixels` 从同一次 Canvas 读取生成深浅两种 PNG，`cutout-cache` 按完整 URL、容差与羽化宽度合并并发处理。最近使用的 32 份结果保留 Blob，只有正在展示的实例持有对象 URL。最后一个实例离开时中止未完成的读取并释放两条 URL。视图监听所在元素及祖先的主题变动，不扫描整页。原地址内容更新时应传入不同的版本 URL。

### 文档读写边界

`document-view` 使用独立的 WDF 格式库校验和规范化 JSON，按允许的节点直接生成 React 内容。入口不导入编辑器。只读与编辑共享私有排版 CSS Module，诊断以数据路径和代码为准。应用负责加载和替换文档对象。

`document-card` 组合完整的阅读入口和按钮。窄屏使用原生顶层的同一张卡片，通过 `card-morph` 计算展开和收起矩形，`viewport-focus` 处理软键盘视口、滚动锁及焦点。宽屏用原位占位和工具栏过渡。进入会话时固定展示方式，外部内容更新只更新阅读层。

`editor-session` 在进入编辑时把规范 WDF 转成 Tiptap 文档，编辑期间保留选择和撤销栈，提交时才转换回 WDF。对外用 `readOnly` 和异步 `save` 表达权限及保存，不再向应用暴露编辑器内部 Context。与旧版一致，`onSave` 单独使用时只是快捷键通知。请求失败保留编辑器，切换记录时应用应以记录 ID 设置 React 的 `key`，卸载会中止旧请求。

`composer` 复用完整的 `document-card` 和按钮。以 `clientId` 标识一次创建，ID 变化会卸载旧会话。新卡取消或提交空文档时会收起。沿用原版的空文档判定，无块或只有一个空白段落才算空。空标题和多个段落也保留其结构。已落位的卡片取消编辑回到上次保存内容。未提供 `isClosing` 时自行收起，提供时由宿主响应 `onCancel` 控制退出。外壳只观察自身动画，退出后通知一次 `onExitAnimationEnd`。
