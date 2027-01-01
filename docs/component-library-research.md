# shadcn 按需分发与组件库源码调研

**weimo-ui-one · 技术决策参考**　｜　报告日期 2027-01-01　｜　源码与社区数据截至 2026-12-31 UTC

## 1. 结论与建议

**首批保留 React 19 和 CSS Modules。简单控件用原生 HTML，菜单与弹层按功能引入 Radix 分包。仅通过 shadcn Registry 分发，先用 `button` 和标签导航 `tree` 验证交付。** 三个项目最值得借鉴的做法分别是 shadcn/ui 的源码分发协议、coss ui 的交互细节，以及 Dice UI 对复杂组件的行为测试。首批不引入多套底层实现、样式生成器或全局主题安装步骤。

| 决策 | 关键证据 | 对 Weimo 的具体影响 |
| --- | --- | --- |
| 一个用户任务对应一个安装名 | Dice UI 的内部条目可直接获取。本地 CLI 也能解析同类条目 | `@weimo/tree` 包含标签行与操作菜单。没有 `row.json`、`tag-actions.json`、`theme.json`，不要求用户拼装 |
| 安装验收延伸至宿主构建 | 四个样例的 `--dry-run` 都成功。在刻意精简的宿主里，三个命令执行完成，一个在写入组件后更新 CSS 时中断，四个样例都缺少依赖 | 为 Weimo 保留独立安装目录，核对文件内容、依赖、类型、构建和真实交互 |
| 品牌在运行时切换 | 三家都把视觉角色与组件状态分开。Weimo 真实主题文件在两种安装顺序下内容一致 | 橙色用于主操作，蓝色用于当前标签与焦点。组件随带同一份有作用域的主题，换品牌无需重装 |
| 每次用空目录构建 | 本地从清单移除 `row` 后，原地重建仍保留旧文件。coss 快照中也有一份索引外 JSON | 校验实际可下载文件和公开清单完全相符，部署后验证已撤销地址 |
| 只维护一套实现 | shadcn 的 Base UI 与 Radix 目录有 64 个同名 UI 条目，Dice UI 有 53 个，后者专门编写了差异报告 | 遇到手势、焦点、无障碍或体积问题时，用同一业务样例重新比较底层库 |

> **本次边界**　已下载并阅读三个仓库，核对公开安装数据，在独立临时宿主运行官方 CLI。本文提出实施建议，未发布组件，也未将上游源码引入 Weimo。实验覆盖范围和失败条件见第 6 节。

## 2. 为什么选这三个项目

筛选条件为公开源码、提供 shadcn 按需安装、使用 Radix 或 Base UI、至少 2,000 个 GitHub Stars，且在 2026-12-02 至 12-31 的 30 个 UTC 日期内有可核实的组件改动。用 Stars、Forks 和官方目录收录衡量社区关注及采用意愿，用合并记录核对持续维护。它们无法衡量用户满意度、生产稳定性或无障碍合规程度。选样侧重不同工程问题。

| 项目与固定提交 | Stars / Forks | 提交日期 UTC | 合并 PR（用户 / 机器人） | 近期人工维护实例 |
| --- | ---: | --- | ---: | --- |
| [shadcn/ui](https://github.com/shadcn-ui/ui) · [00d00f6](https://github.com/shadcn-ui/ui/tree/00d00f6a6c64c5854dcfa5be1351d9f00c57383c) | 132,171 / 11,264 | 12-28 | 90（29 / 61） | 12-07 修复 UI SDK 版 Tooltip、Popover 闪烁。[#13057](https://github.com/shadcn-ui/ui/pull/13057) |
| [coss ui](https://github.com/cosscom/ui) · [aede69d](https://github.com/cosscom/ui/tree/aede69db2617f2db280be19bc2628630eafe0517) | 11,425 / 600 | 12-30 | 5（5 / 0） | 12-30 修复按住相邻标签时的开关反馈，另有从右到左布局的抽屉手势修复。[#944](https://github.com/cosscom/ui/pull/944) · [#892](https://github.com/cosscom/ui/pull/892) |
| [Dice UI](https://github.com/sadmann7/diceui) · [d52f197](https://github.com/sadmann7/diceui/tree/d52f1976760f5df2eaf1d84dbedae653343bd0af) | 2,155 / 94 | 12-31 | 191（186 / 5） | 12-31 修复触屏关闭后的焦点恢复、上传示例长文件名遮挡删除按钮。[#605](https://github.com/sadmann7/diceui/pull/605) · [#606](https://github.com/sadmann7/diceui/pull/606) |

数据来自 GitHub 仓库 API 与按合并日期检索的 PR。按作者账号类型拆分，包含文档和依赖更新。三者的 PR 作者中，`User` 类账号分别有 2、5、3 个，不能由 PR 数推断团队规模。采集于 12-31 23:58 UTC，最后两分钟或索引延迟可能产生小幅差异。coss 和 Dice 都收录在 shadcn 的 Registry 目录。三个快照均为 MIT，保留各自的许可证。[coss 目录项](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/registry/directory.json#L1058-L1061) · [Dice 目录项](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/registry/directory.json#L1194-L1197)

### 代码规模与维护面

| 观察维度 | shadcn/ui | coss ui | Dice UI |
| --- | --- | --- | --- |
| 主要研究对象 | 官方 CLI、Registry 解析器和多实现模板 | 单一 Base UI 体系和大量组合示例 | 文件上传、响应式弹层等高级组件 |
| 安装地址 | 内置名称与按样式发布的 JSON | `@coss/{name}` 固定路径 | `@diceui/{name}` 按宿主样式选择路径 |
| UI 条目 | Base 65、Radix 64、Aria 62、UI SDK 63 | 59 个 UI 条目，含集合入口，另有 532 个 block | Base、Radix、UI SDK 各 53 |
| 视觉实现 | 变体函数、样式模板、语义色 | Tailwind 状态选择器、CSS 变量、组件级补充变量 | 视觉模板映射、默认回退、共享语义色 |
| 主要成本 | 跨底层与跨风格验证 | 对宿主工具、全局主题和 DOM 结构有依赖 | 重复实现、依赖来源和焦点行为需要专门测试 |

口径为 shadcn 与 Dice 各底层 `ui/_registry.ts` 导出数组中 `registry:ui` 的唯一名称，coss 取提交中的 `public/r/registry.json`。不累计同名实现，不包含 Dice 单独同步的全部上游文件。数量描述维护范围，不能直接当作成熟产品总数或质量排名。[统计与复验说明](./research/README.md)

## 3. shadcn 如何把一个组件交给用户

### 三种地址与一个发布选择

| 方式 | 机制和限制 | 适用判断 |
| --- | --- | --- |
| HTTP 单项 URL | CLI 读取一个完整的条目 JSON，适合预览与独立验证。裸地址本身没有固定版本的保证。[Registry 入门](https://ui.shadcn.com/docs/registry/getting-started) | 用于本地验收、审查候选产物 |
| 命名空间 | 宿主 `components.json` 把 `@weimo` 绑定到含 `{name}` 的地址模板。CLI 根据名称获取同一份 JSON。也能按 `{style}` 切换路径。[命名空间](https://ui.shadcn.com/docs/registry/namespace) | **用户指南只保留这一入口**。每个成品一个稳定名称，品牌不参与 URL |
| GitHub 仓库地址 | 可从根目录 `registry.json` 和源文件直接解析 `owner/repo/item#ref`。依赖项不会自动继承父项的 ref。[GitHub Registry](https://ui.shadcn.com/docs/registry/github) | 适合固定提交评审。Weimo 无需另行维护一套公开命令 |

命名空间与 HTTP 可以共享同一套静态产物。建议生成已验证的不可变发布目录，测试通过后再切换公开地址。用户得到可编辑的本地源码，已有副本不会随上游发布自动更新。升级文档先展示 `--dry-run` 和 `--diff`，保留用户改动。[CLI](https://ui.shadcn.com/docs/cli) · [地址解析实现](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/packages/registry/src/registry/address.ts) · [安装与差异预览](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/packages/shadcn/src/commands/add.ts)

### 一次安装的依赖边界

1. **发布端**用 `registry.json` 描述允许安装的条目。规模扩大时可以用 `include` 拆分清单。CLI 构建时读取文件，输出汇总索引和每个条目的 JSON。[清单格式](https://ui.shadcn.com/docs/registry/registry-json) · [build 实现](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/packages/shadcn/src/commands/build.ts#L42-L96)
2. **解析端**递归处理 `registryDependencies`。裸名如 `dialog` 指向 shadcn 内置条目，引用自定义来源应明确命名空间或 URL。`dependencies` 指定 npm 运行依赖，`files` 指定随本项复制的源码和资源。[条目规范](https://ui.shadcn.com/docs/registry/registry-item-json) · [依赖解析](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/packages/registry/src/registry/resolver.ts)
3. **宿主端**按别名写入。`@components/weimo/tree.tsx` 在 `aliases.components = "@/parts"` 的宿主落到 `src/parts/weimo/tree.tsx`。样式文件可用 `registry:file` 配明确的 `target`，组件通过相对路径导入。见第 6 节实验 C。
4. **公开范围**由实际发布的 JSON 和组件入口导出共同决定。`registry:internal` 被 CLI 排除在可选搜索类型之外，仍可能有独立 URL。源码交付后用户当然能查看和修改私有文件，项目只承诺主入口的稳定 API。[搜索类型过滤](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/packages/registry/src/registry/search.ts#L394-L400)

对 `tree` 的具体要求是把组件、CSS Module、主题和私有操作菜单列在同一个 `files` 中，行逻辑可直接留在 `tree.tsx`。只有实际使用且不属于宿主约定的第三方库进入 `dependencies`。用户无需事先安装通用树、按钮、工具包或主题。

## 4. 三个项目的源码取舍

### 4.1 shadcn/ui · 学习分发协议和变体组织

**源码路径。** `apps/v4/registry` 保存不同交互底层、UI 模板、视觉风格和主题，`apps/v4/scripts/build-registry.mts` 负责生成站点及发布内容。`packages/registry` 处理地址、依赖和校验，`packages/shadcn` 提供 CLI。官方站点有 4 类底层和 8 种风格定义。普通 Registry 可直接使用官方构建命令，无需复制站点生成流程。[底层清单](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/registry/bases.ts) · [风格清单](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/registry/styles.tsx) · [站点构建](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/scripts/build-registry.mts#L34-L75) · [校验器](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/packages/registry/src/registry/validate.ts)

**追踪一个 Button。** Radix 版允许 `asChild` 通过 `Slot.Root` 合并到子元素，Base UI 版使用 `ButtonPrimitive` 和对应属性。两端都通过 Class Variance Authority（CVA） 将尺寸与外观映射成类名，保留 `data-slot` 等状态标记。以 Vega 为例，`cn-button-variant-default` 在样式模板中对应成对的主色和前景色，具体颜色由浅色、深色主题提供。好处是改变视觉规格时可保留交互结构。[Radix Button](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/registry/bases/radix/ui/button.tsx) · [Base Button](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/registry/bases/base/ui/button.tsx) · [Vega 规则](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/registry/styles/style-vega.css#L145-L153) · [主题表](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/registry/themes.ts)

**代价与启示。** 新项目自 2026-07-02 默认采用 Base UI，Radix 仍受支持。两版同名按钮既有不同组合 API，也依赖各自初始化配置声明的 npm 包。只切换底层并不能自动保持调用契约。Weimo 首批按钮用原生 `button`，用有限的 `variant` 和 `size` 驱动局部规则。公开接口不透传 `asChild`、`render` 或底层类型，也无需为了几个变体引入 CVA。[官方变更记录](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/content/docs/changelog/2026-07-base-ui-default.mdx#L1-L7) · [Base 初始化依赖](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/registry/bases/base/registry.ts#L13-L30) · [Radix 初始化依赖](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/registry/bases/radix/registry.ts#L13-L25)

### 4.2 coss ui · 学习成品交互和依赖治理

**源码路径。** `apps/ui/registry/index.ts` 汇总 UI、组合示例、主题、字体、辅助函数与 hooks，`registry/default/ui` 是安装源码。构建脚本生成预览索引、规范化路径，再调用官方 `shadcn build`。独立脚本扫描 import 并与 Registry 依赖声明比较。这种做法能提前发现站点本身已经安装、独立用户却拿不到的模块。[聚合入口](https://github.com/cosscom/ui/blob/aede69db2617f2db280be19bc2628630eafe0517/apps/ui/registry/index.ts) · [构建脚本](https://github.com/cosscom/ui/blob/aede69db2617f2db280be19bc2628630eafe0517/apps/ui/scripts/build-registry.mts) · [依赖检查](https://github.com/cosscom/ui/blob/aede69db2617f2db280be19bc2628630eafe0517/apps/ui/scripts/validate-registry-deps.mts)

**追踪加载按钮。** Button 用 Base UI 的 `useRender` 与 `mergeProps` 组合属性。默认使用原生按钮类型，加载时保留内容、叠加 Spinner、设置禁用和加载标志。`dialog` 又引用 `@coss/button` 与 `@coss/scroll-area`，因此单个对话框会引入下一层文件。优点是集中维护加载行为，成本是用户只看安装名时看不见全部依赖。[Button 实现](https://github.com/cosscom/ui/blob/aede69db2617f2db280be19bc2628630eafe0517/apps/ui/registry/default/ui/button.tsx#L49-L96) · [UI 清单](https://github.com/cosscom/ui/blob/aede69db2617f2db280be19bc2628630eafe0517/apps/ui/registry/registry-ui.ts) · [公开 Dialog 数据](https://coss.com/ui/r/dialog.json)

**样式系统。** 全局 CSS 用 `@theme inline` 将语义变量映射到 Tailwind。Button 条目按浅色、深色补充 `destructive-foreground`。Switch 用相邻元素和按压状态修复点击标签时的视觉反馈，说明选择器与 DOM 顺序也构成维护约束。Weimo 可以复用加载时保持宽度、键盘焦点可见等行为测试，局部样式优先依赖明确的状态属性，避免跨越宿主的标签结构。[主题定义](https://github.com/cosscom/ui/blob/aede69db2617f2db280be19bc2628630eafe0517/packages/ui/src/styles/globals.css) · [Switch 实现](https://github.com/cosscom/ui/blob/aede69db2617f2db280be19bc2628630eafe0517/apps/ui/registry/default/ui/switch.tsx#L11-L25) · [公开 Button 数据](https://coss.com/ui/r/button.json)

**两项发布成本。** `@coss/style` 引入工具、字体与 `@coss/ui`，后者有 55 个直接 Registry 依赖，适用于整套设计起步。另一个观察是快照中的 `public/r` 顶层有 609 份条目 JSON，索引只有 608 个名称。多出的 `p-input-group-25.json` 指向快照中已不存在的源文件。这里仅描述固定提交的磁盘状态，未据此推断生产部署。Weimo 应让每个组件随带必要样式，并校验索引与产物双向一致。[官方安装指南](https://coss.com/ui/docs/get-started) · [style 依赖](https://github.com/cosscom/ui/blob/aede69db2617f2db280be19bc2628630eafe0517/apps/ui/registry/registry-styles.ts#L134-L145) · [额外文件](https://github.com/cosscom/ui/blob/aede69db2617f2db280be19bc2628630eafe0517/apps/ui/public/r/p-input-group-25.json)

### 4.3 Dice UI · 学习复杂状态和可重复的行为测试

**源码路径。** `docs/registry/registry.ts` 汇总三套底层实现，路由按样式定位条目，默认 `base-nova`，旧风格名称映射到 `radix-vega`。构建脚本为不同组合生成数据，扫描 `cn` 引用并补充依赖。专门的导入测试检查递归依赖能否覆盖本地引用，差异脚本会过滤 `asChild`、`render` 等预期差别后报告剩余差异。该脚本始终正常退出，发现差异仍需人工判断。[入口](https://github.com/sadmann7/diceui/blob/d52f1976760f5df2eaf1d84dbedae653343bd0af/docs/registry/registry.ts) · [路由](https://github.com/sadmann7/diceui/blob/d52f1976760f5df2eaf1d84dbedae653343bd0af/docs/next.config.ts#L119-L135) · [常量](https://github.com/sadmann7/diceui/blob/d52f1976760f5df2eaf1d84dbedae653343bd0af/docs/lib/constants.ts) · [构建](https://github.com/sadmann7/diceui/blob/d52f1976760f5df2eaf1d84dbedae653343bd0af/docs/scripts/build-registry.mts#L38-L108) · [导入测试](https://github.com/sadmann7/diceui/blob/d52f1976760f5df2eaf1d84dbedae653343bd0af/docs/registry/test/registry-imports.test.ts) · [差异报告](https://github.com/sadmann7/diceui/blob/d52f1976760f5df2eaf1d84dbedae653343bd0af/docs/scripts/check-drift.mts#L1-L18)

**追踪文件上传。** Radix 版本用 Slot、方向上下文与 `@base-ui/utils/store` 的局部状态和选择器，显式释放临时预览 URL。Radix 安装数据声明 `@base-ui/utils@0.5.0`，这里使用的是工具模块。Base 版另引用内置 `direction`。两版公开 TSX 分别有 1,432、1,494 行。测试让同一组受控增删场景跑遍三个底层。优点是行为契约可验证，成本是修复可能分散在多个大文件。[上传实现](https://github.com/sadmann7/diceui/blob/d52f1976760f5df2eaf1d84dbedae653343bd0af/docs/registry/bases/radix/ui/file-upload.tsx) · [受控测试](https://github.com/sadmann7/diceui/blob/d52f1976760f5df2eaf1d84dbedae653343bd0af/docs/registry/test/file-upload-controlled.test.tsx) · [Radix 数据](https://diceui.com/r/radix-nova/file-upload.json) · [Base 数据](https://diceui.com/r/base-nova/file-upload.json)

**样式与弹层。** 构建时合并自有样式和 shadcn 风格映射，缺少自有风格时回退到默认样式。响应式对话框按屏宽切换 Dialog 与 Drawer，移动端显式处理初始焦点。多个原语组合后，键盘和触摸路径都要重新验证。Weimo 的窄屏侧栏先沿用同一套 Dialog 焦点机制，覆盖打开期间改变窗口尺寸、触摸外部关闭、触发器消失三种情况。[风格映射](https://github.com/sadmann7/diceui/blob/d52f1976760f5df2eaf1d84dbedae653343bd0af/docs/scripts/style-maps.mts#L24-L39) · [全局语义色](https://github.com/sadmann7/diceui/blob/d52f1976760f5df2eaf1d84dbedae653343bd0af/docs/styles/globals.css) · [焦点处理](https://github.com/sadmann7/diceui/blob/d52f1976760f5df2eaf1d84dbedae653343bd0af/docs/registry/bases/radix/ui/responsive-dialog.tsx#L161-L187)

**对 Weimo 的取舍。** `image-uploader` 保留一个成品入口，内部按文件身份、上传请求和预览 URL 生命周期划分职责。先验证取消后旧请求晚到、重试、卸载释放和超长文件名，再决定是否拆出专用状态模块。`tree` 借鉴同一行为测试覆盖多种模式的做法，针对受控与非受控、纯导航与带菜单排列测试，保持一份标签导航源码。

## 5. 样式系统怎样支持橙蓝和后续品牌

三个项目都使用 Tailwind。可迁移的设计是把**品牌输入、语义颜色、组件状态**分开。Weimo 面向已有应用，首个宿主只承诺 Vite 的 CSS Modules 能力。保留局部 CSS 可以减少对用户全局样式、工具函数和构建插件的前置要求。代价是团队要自己维护焦点、禁用、尺寸、动效和强制颜色的统一标准。

| 设计问题 | 上游可借鉴的做法 | Weimo 具体约定 |
| --- | --- | --- |
| 替换品牌 | shadcn 将主色和前景色成对管理 | 宿主只传 `--wm-brand`、`--wm-accent`。`orange-blue` 取 `#FF7926` 和 `#3264ED`，主题派生可读的按钮背景与文字 |
| 按钮与标签 | coss 使用组件状态和插槽标记 | 按钮用 `--wm-action` / `--wm-on-action`，当前标签用 `--wm-selected` / `--wm-selected-ink` 与 `aria-current`，焦点用 `--wm-focus`。危险操作保持独立语义色 |
| 明暗和局部覆盖 | 三家都维护语义变量与明暗规则 | `data-wm-brand` 与 `data-wm-mode` 独立。主题在每个 `[data-wm-ui]` 根重新求值，CSS Module 只引用角色。嵌套品牌互不污染 |
| 弹层与宿主 | Dice 的响应式组件提示要覆盖不同渲染路径 | 局部主题下给 Portal 指定同作用域、不会被裁切的容器。菜单打开中切换品牌，颜色实时更新，焦点和选中不丢失 |
| 分发与升级 | coss 按条目补充变量，Dice 构建时展开风格 | 统一交付 `_internal/theme.css`，不改写宿主 `:root`、`.dark` 或全局 CSS。新角色优先追加，改名时保留过渡别名并验证旧组件搭配新主题 |

例如品牌从橙蓝切到纯蓝时，只改容器的 `data-wm-brand`。标签树不需要订阅 React Context，也无需下载另一份 `tree.json`。本地项目提供了主题源文件、可交互预览与对比度和浏览器约束说明。自定义颜色、弹层裁切和高对比度模式仍需对真实组件复测。

## 6. 安装实验与结果

### 实验 A · 比较线上条目实际交付的内容

对官方地址取样，记录响应哈希、文件数、依赖字段及 CSS 变量。以下八个地址均返回 HTTP 200，另下载 coss 的 Spinner 作为传递依赖。公开站点与仓库 HEAD 分别取样，未假设部署与提交一一对应。

| 公开条目 | `dependencies` 原值 | `registryDependencies` | 观察 |
| --- | --- | --- | --- |
| shadcn [Radix Button](https://ui.shadcn.com/r/styles/radix-nova/button.json) / [Base Button](https://ui.shadcn.com/r/styles/base-nova/button.json) | 均为 `cn` | 无 | 各一个 TSX。原语与 CVA 在初始化样式层声明 |
| coss [Button](https://coss.com/ui/r/button.json) | `@base-ui/react` | `@coss/spinner` | 递归得到两份 TSX，并尝试补充明暗变量 |
| coss [Dialog](https://coss.com/ui/r/dialog.json) | `@base-ui/react` | `@coss/button`、`@coss/scroll-area` | 直接依赖之外还会经按钮带入 Spinner |
| Dice [Radix File Upload](https://diceui.com/r/radix-nova/file-upload.json) | `cn`、`radix-ui`、`@base-ui/utils@0.5.0` | 无 | 安装后的图标引用还需 `lucide-react` |
| Dice [Base File Upload](https://diceui.com/r/base-nova/file-upload.json) | `cn`、`@base-ui/react`、`@base-ui/utils` | `direction` | 同一名称因底层选择而有不同安装内容 |
| Dice [Responsive Dialog](https://diceui.com/r/radix-nova/responsive-dialog.json) | `cn`、`@base-ui/utils@0.5.0` | `dialog`、`drawer` | 依靠两个内置条目组合 |
| Dice [Form](https://diceui.com/r/radix-nova/form.json) | `cn`、`radix-ui`、`react-hook-form` | `label` | 类型为 `registry:internal`，仍可用 URL 获取 |

Dice 的内部 Form 在[内部清单](https://github.com/sadmann7/diceui/blob/d52f1976760f5df2eaf1d84dbedae653343bd0af/docs/registry/bases/radix/internal/_registry.ts#L1-L11)声明，构建脚本的[公开输出类型列表](https://github.com/sadmann7/diceui/blob/d52f1976760f5df2eaf1d84dbedae653343bd0af/docs/scripts/build-registry.mts#L38-L51)也允许这一类型。它可以服务于组合安装。Weimo 的产品要求更严格，内部文件不能有单独安装名。

### 实验 B · 成功写入后，宿主能否编译

将取回的原始 JSON 用本地 HTTP 服务提供，`@coss/spinner` 同样指向本地副本。先用官方 CLI 预演，再在四个彼此独立的临时目录执行 `add -y`。宿主提供 React、TypeScript、Vite、路径别名和 `components.json`，刻意留空 `src/index.css`，未运行完整的 shadcn 初始化，也未预装 Tailwind、图标库或 `@/lib/utils`。这样可以测出一个外部 Registry 对宿主的隐含要求。

| 样例 | 精简宿主的 `add` | 第一次 `tsc` 失败原因 | 补齐前提后 `tsc` / Vite |
| --- | --- | --- | --- |
| shadcn Radix Button | 通过，写入 1 份 TSX | 缺 `radix-ui`、`class-variance-authority` | 通过 / 通过 |
| shadcn Base Button | 通过，写入 1 份 TSX | 缺 `@base-ui/react/button`、`class-variance-authority` | 通过 / 通过 |
| coss Button | 已写入 2 份 TSX，更新空 CSS 时出现 `proxyOf` 错误 | 缺 CVA、`lucide-react`、`@/lib/utils` | 通过 / 通过 |
| Dice Radix File Upload | 通过，写入 1 份 TSX | 缺 `lucide-react` | 通过 / 通过 |

对照组为各样例补齐缺失依赖，配置 Tailwind 和 Vite 插件、路径别名与最小主题。coss 先准备含 `@theme inline`、`:root`、`.dark` 的 CSS 再安装，并在宿主工具文件转出 `cn`。四组都对安装后的模块执行严格类型检查和生产打包。实验入口导入模块并读取导出列表，没有挂载完整 UI，不能据此比较包体积、视觉一致性或运行时无障碍表现。[coss 推荐环境](https://coss.com/ui/docs/get-started) · [Dice 上传文档](https://www.diceui.com/docs/components/file-upload)

**结果解释。** 两个环境检验的是不同支持范围。精简宿主故意省略上游通常通过初始化提供的基础设置，失败不能推导出按上游文档初始化也会失败。对 Weimo 的直接启示是，若要承诺无 Tailwind 的宿主能用，所有入口都要在这种环境里单独验证。安装报错后也要检查已写入的文件，避免误以为 CLI 自动回滚。

#### 再用真实初始化的宿主交叉验证

另建四个具备 Tailwind 4 和别名的 Vite 项目，分别运行 `shadcn init --template vite --base base --preset nova` 或相应的 `--base radix`，随后直接请求官方内置名称或第三方命名空间，不再使用本地镜像。四个目标样例最终都通过了类型检查和生产构建。

- **shadcn 两版 Button**　初始化时已经生成按钮。再次 `add button` 跳过相同文件。
- **Dice 上传**　Radix 宿主直接 `add @diceui/file-upload`，成功生成上传文件，并能解析初始化提供的图标依赖。
- **coss 按钮**　Base 宿主已有同名 `button.tsx`。在本次无交互环境中，CLI 写入 Spinner 后询问是否覆盖，进程返回 0。此时 `button.tsx` 的 SHA-256 与另一份干净 Base 样例中的原按钮完全相同，类型检查和构建也都能通过。仅在一次性目录中允许覆盖后，确认新按钮包含 `useRender` 与 Spinner，再次通过检查。

**验收应核对实际落盘的实现。** 这次同名冲突说明仅凭退出码与构建成功，仍可能验证了宿主已有的按钮。Weimo 使用 `@components/weimo/` 独立路径。CI 在预置 `ui/button.tsx` 的宿主安装 `@weimo/button`，验证原按钮哈希未变，并让测试页面明确导入 Weimo 路径。用户目录中的修改应由用户审查差异后决定如何合并。

### 实验 C · 内部条目、历史残留与主题复用

使用 `shadcn@4.24.1`、本地 HTTP 和自建最小清单。这里的 `tree`、`button` 仅用于验证安装机制，主题来自本项目的真实 CSS。实验未使用 Weimo 正式组件。

| 操作 | 实际结果 | 发布要求 |
| --- | --- | --- |
| 同时声明 `tree` 和标记为 `registry:internal` 的 `row` | 生成 `row.json`，`add @wmprobe/row --dry-run` 能解析 | 私有源码直接归属成品的 `files` |
| 去掉 `row`，向原输出目录再次构建 | `row.json` 仍在磁盘 | 构建到全新的空目录，不能只检查新索引 |
| 保留 `tree` 并向空目录构建 | 仅索引与 `tree.json`。行地址找不到，`tree` 正确包含内部行文件 | 检查实际静态目录、部署路由和缓存中的旧地址 |
| 加入 `button`，两个样例都携带真实主题。分别安装树→按钮→树、按钮→树→按钮 | 最终两边文件路径与 SHA-256 完全相同。主题与原文件相同，宿主空 CSS 保持不变 | 固定共享文件目标，继续补测已有本地修改与跨版本升级 |

## 7. 对首批实施的影响

### 技术选择与重新评估条件

**保留单一底层方案。** 项目先前对同一标签树原型的测量中，含行菜单的标签树用 Radix 分包为 37.3 KiB，Base UI 为 61.0 KiB，口径是外置 React、生产压缩后的 JS gzip。该结果属于先前标签树原型，不能外推为库的普遍体积差异。纯导航时当前静态导入仍会安装和打包菜单依赖，应在文档如实说明。

**保留引入 Base UI 的评估条件。** 若窄屏侧栏必须支持手势、定位或焦点行为长期依赖手写补丁，再用同一业务样例比较 [Base UI Drawer](https://base-ui.com/react/components/drawer) 与现有 [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) 方案。比较触摸、键盘、嵌套弹层、焦点恢复和实际 JS/CSS 增量。确认收益后替换内部实现，继续维持一套对外 API。

### 建议按此顺序验收

| 顺序 | 交付项 | 通过条件 |
| --- | --- | --- |
| P0 · 发布边界 | 一份正式清单和全新构建目录 | 索引中的组件名与实际条目 JSON 文件名完全一致。未列入清单的 `row`、`tag-actions`、`theme` 及未验收地址在当前发布路径返回 404，索引自身单独计数 |
| P0 · 独立使用 | 分别安装 `button` 和 `tree` | 默认及自定义别名均可用。无 Tailwind、无助手函数的宿主与已初始化的 shadcn 宿主都通过类型检查、打包和浏览器渲染。记录新增文件与 npm 依赖 |
| P0 · 成品 API | `Button` 和 `TagTree` | 按钮默认不提交表单，纯图标必须有可访问名称。标签树只导出 `TagTree` 与类型 `TagNode`、`TagTreeProps`。验证完整路径、零计数、同级互斥、选中祖先展开、菜单 Esc 回焦 |
| P0 · 主题与升级 | 组合、倒序、重复安装和已修改宿主 | 同版本只留一份主题，宿主 CSS 与配置不被改写。已有修改可预览差异。覆盖橙、蓝、橙蓝 × 浅色、深色，以及局部品牌中的菜单 |
| P1 · 复杂交互 | `sidebar`、`image-uploader` 等进入相应实施批次 | 验证触摸外部关闭与焦点恢复，覆盖异步取消、晚到响应、旧预览释放和长文件名。只读组件安装不能带入编辑器 |

`tree` 始终指向 `weimo-ui-tagtree` 的标签导航需求。使用嵌套列表与并列按钮分别承担选择、收展和菜单操作，整个设计不需要通用 Tree 引擎。沿用项目的组件清单与实施批次，候选项逐个验收，agent 和 OCR 仍在范围外。

## 8. 复核入口与限制

- **源码**　三个仓库分别作深度 1 的 Git 克隆，保留完整工作树、固定提交和许可证，未下载完整历史。各节源码链接锁定 SHA。外部站点和命名空间内容会继续变化。
- **数据**　[调研数据与复验说明](./research/README.md)列出了固定提交、实验步骤及本地附件。参考仓库、实验脚本和原始数据仅保存在调研工作区。
- **实验环境**　Node 26.14.0、shadcn 4.24.1、React 19.3.1、TypeScript 7.1.2、Vite 8.4.6。对照组使用 Tailwind 4.3.5。使用 npm 且禁用安装生命周期脚本，`strict` 开启，`skipLibCheck` 开启，`rsc` 关闭。未运行三家仓库的全量 CI，未覆盖服务端渲染或各浏览器支持矩阵。
- **后续复评**　CLI 升级时先重跑实验 C。基础库或打包器升级时复测真实消费者。外部条目哈希变化时重新采集和分析，避免把新发布行为归因于旧源码。
