# 技术选型与验证

## 迁移决策

依据[迁移试验](./core-migration-assessment.md)，One 保持独立仓库和分发边界，逐项吸收成熟实现。先在相同宿主、状态和操作序列下核对原版，再做局部重构。替换原语需要同时核对交互、可访问性、首屏和操作成本。参考实现只出现在采集或对比环境里。

## 调研后的决策

**首批采用 React 19、严格 TypeScript、CSS Modules 和按功能引入的 Radix Primitives。** 保持一套可读源码、一个 shadcn Registry、每个成品一个入口。安装后用户只需理解它的业务参数。技术选择按用户要完成的任务、独立安装成本、可访问性、样式隔离与长期维护量评估。

| 调研发现 | 采用的做法 | 控制的成本 |
| --- | --- | --- |
| shadcn/ui 通过不同底层和风格生成成品，Base UI 与 Radix 有 64 个同名 UI 项 | 采用官方 CLI、清单、显式目标路径和语义颜色。交互与外观分开 | 只维护一套组件实现。换品牌不增加 TSX、风格目录或安装命令 |
| coss ui 的加载态、按压反馈和依赖检查值得复用，默认宿主中又有同名按钮冲突 | 用原生语义和明确状态属性，反查导入与安装清单。组件统一放在 `@components/weimo/` | 免去额外工具文件、全局样式注入与宿主组件覆盖 |
| Dice UI 对受控状态和焦点恢复有跨实现测试，内部项仍可通过 URL 取得 | 同一套行为用例覆盖受控、非受控、纯导航、带操作。私有文件直接归属成品 | 不复制多套底层源码，内部行、工具和主题没有公开地址 |
| 三家样例在精简宿主都需要额外前提 | 明确宿主最低条件，交付前执行独立安装、文件核对、构建和浏览器操作 | 避免只在开发站或已初始化的应用中可用 |

依据见[三库源码调研与安装实验](./component-library-research.md)。本次重新验证了宿主配置、真实弹层和菜单分包，下面分开记录旧原型与新增实验。

### 首批支持范围

- **目标宿主**为 Vite 8 客户端应用、React 与 React DOM 19、TypeScript、CSS Modules、可解析的别名和 `components.json`。无 Tailwind 与已初始化 shadcn 两类应用都要通过。最低配置和安装路径见[按需分发](./registry-delivery.md)。
- **工程基线**为单一私有 pnpm 工程，使用受支持的 Node LTS，锁定经 CI 验证的 CLI、工具与直接依赖。开发工程以 TypeScript 7 严格模式为目标，同时用 TypeScript 6 检查交付源码。禁止要求用户启用实验性编译器选项。
- **验证范围**。本地 Biji 和 Douban Web 工程均使用 React 19、Vite 8、TypeScript 6，并声明 Base UI。Biji 有路径别名和 Tailwind，Douban Web 的当前配置未声明这两项。验证使用独立样例，未改动或迁移真实应用。服务端渲染、RSC、其他构建器与旧浏览器待实测后再列为支持。

## 先明确要解决的交互

依据 `weimo-ui-tagtree`、Biji 侧栏及 Douban 分面筛选的行为重新设计。迁入经过验证的标签算法，用 One 的受控状态、语义与焦点契约修正已知偏差。

- **Biji** 需要标签计数、同级互斥、保持选中标签可见、重命名和删除，以及「未标签」单行禁用菜单。
- **Douban** 需要纯导航。完整标签值用于标识筛选条件，显示名、路径段数和实际父子层级可各不相同。再次点击同一选项仍要通知应用。
- **标签面包屑** 复用完整标签值，独立承担路径回退和长路径折叠。用户无需安装行、模型或菜单。

标签选择、展开和菜单是同一行内三个独立动作。用嵌套列表表达层级，用原生按钮提供操作。展开按钮遵守 [WAI-ARIA Disclosure 交互规范](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)，不声明需要额外复合键盘协议的 `treegrid`。标签状态及边界情况见[源码架构和公开契约](./source-architecture.md)。

## 底层库取舍

| 场景 | 技术选择 | 理由 |
| --- | --- | --- |
| 标签树与面包屑 | React 状态、纯函数、语义化 HTML 和 CSS Modules | 维护完整标签、同级互斥和祖先保护即可。层级、计数、键盘操作与动效可分别测试 |
| 标签行操作、长路径折叠、通用菜单 | [Radix Dropdown Menu](https://www.radix-ui.com/primitives/docs/components/dropdown-menu) | 将菜单定位、方向键、Esc 关闭和焦点恢复交给同一套原语。菜单项结构及事件在内部转换 |
| 对话框和侧栏 | [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) 与局部 CSS | 对话框和窄屏侧栏共用焦点管理，侧栏从侧边滑入。滑动手势独立评估 |
| 滑块试验 | 优先保留原生 range 和局部绘制 | 阶段 1 验证盒模型、键盘、鼠标和分发。阶段 4 再以步长、禁用、触摸和边界值决定是否需要 Radix Slider |
| 开关和工具栏 | [Radix Primitives](https://www.radix-ui.com/primitives/docs/overview/introduction) 对应的分包 | 按实际引用声明 `@radix-ui/react-switch`、`@radix-ui/react-toolbar` 等依赖。锁文件和组合安装测试检查版本重复 |
| 按钮、卡片、统计和静态内容 | 原生 HTML、React 和 CSS | 无需为静态内容或简单按钮加载交互库。具体功能需要弹层时再按项声明 |

[Base UI Menu](https://base-ui.com/react/components/menu) 也能覆盖标签行操作，[Drawer](https://base-ui.com/react/components/drawer) 支持滑动手势。旧侧栏已有向左滑动关闭功能。Radix 是候选，必须同时验证手势、焦点与断点切换后方可替换。下表的体积实验不包含抽屉。Weimo 自身仅使用一套交互原语。

**为什么没有跟随 shadcn 的默认底层。** [shadcn 新项目默认使用 Base UI](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/content/docs/changelog/2026-07-base-ui-default.mdx)。在已有 Base UI 的应用里继续使用它有复用机会，但包清单中存在某个包并不能证明同一页面已经加载了菜单代码。先以同一功能原型选 Radix，接入真实应用时再测移除旧组件前后的路由增量、重复依赖、焦点和触摸行为。如果 Base UI 方案可稳定减少真实成本且行为用例全部通过，可以替换私有实现，安装名和公开类型保持不变。

## 早期原型一 · 同一份标签树更换菜单

两组使用完全相同的新写标签树原型，均包含受控和非受控状态、祖先展开、同级互斥、分支恢复、计数及重命名和删除。只替换私有的菜单实现。每列独立打包，单位为 gzip 后的 KiB。

| 原语 | 标签树含操作菜单 | 再加对话框和开关 | 再加滑块和工具栏 |
| --- | ---: | ---: | ---: |
| Radix | 37.3 | 41.2 | 46.3 |
| Base UI | 61.0 | 65.4 | 74.8 |

最后一列包含前两列的功能。本轮没有通用树依赖。数据只用于比较同一实验下的 JS 增量，不代表 npm 下载量或正式组件的体积。

- Node 26.14.0、esbuild 0.28.2，浏览器 ESM、ES2022、自动 JSX、生产模式和压缩，React 与 React DOM 外置，CSS 单独输出。以 Node `gzipSync` 的 9 级压缩测量 JS。
- Radix 直接使用 `@radix-ui/react-` 分包。dropdown-menu 2.3.3、dialog 1.3.8、switch 1.4.8、slider 1.7.3、toolbar 1.2.8。对照组用 `@base-ui/react@1.10.0` 对应子路径。
- 两组菜单都有触发器、门户、弹层和两个操作项。扩展组合保留对话框的触发器、遮罩、内容、标题、说明和关闭按钮，开关的轨道与滑块，滑动控件的轨道、范围与手柄，工具栏的按钮、链接与分隔符。各库使用自身所需的定位和控制部件。
- 只切换为纯导航时，组件不显示行菜单。`tree` 这个安装项支持两种用法，早期静态导入让纯导航也加载菜单代码。新方案拟把菜单提取为私有异步模块，见后面的加载对照。npm 安装项保持不变。

## 早期原型二 · 单独安装标签树

在临时项目中通过 [shadcn Registry](https://ui.shadcn.com/docs/registry/getting-started) 构建并用本地 HTTP 服务提供，在另一干净宿主安装 Radix 版本。此实验不依赖旧 UI 工程。

| 检查 | 已验证的结果 |
| --- | --- |
| 分发 | `shadcn@4.24.1 build` 仅生成索引和 `tree.json`。`@weimo/tree` 按宿主的 `@/parts` 别名写入 `tree.tsx`、`tree.module.css` 和 `_internal/tag-actions.tsx`。新增直接运行依赖只有 `@radix-ui/react-dropdown-menu` |
| 公开边界 | 重复安装跳过三份相同文件。`@weimo/row` 返回 404。类型测试确认主入口未公开 `TagTreeRow`、`TagActions`，也不存在独立行路径 |
| 类型与构建 | React 19.3.1、TypeScript 7.1.2 严格模式、Vite 8.4.6，无 Tailwind。类型检查和生产构建通过。Vite 对 Radix 依赖的 `"use client"` 指令发出保留警告，普通客户端页面运行正常。服务端渲染尚未验证 |
| Chrome 标签操作 | 深层选中自动展开祖先、计数为零仍显示、单行菜单禁用、Esc 关闭后回焦、重命名回传 `阅读/日记` 全路径，菜单操作没有切换选中项 |
| Chrome 纯导航 | 无菜单，展开同级会收起之前的分支，返回后能恢复后代展开状态。重复点击选中父项可以收起，Enter 和空格能激活按钮 |

上述结果来自最小验证样例。完整样式、动画、面包屑联动、触屏、读屏和成品跨浏览器表现留待验收。实验版本供复核，实施时锁定通过 CI 的版本。

## 早期原型三 · 共享主题按需安装

用两个最小测试入口依次安装 `button` 和 `tree`，两者都导入[同一份主题文件](../registry/weimo/_internal/theme.css)。`shadcn@4.24.1` 首次写入 `_internal/theme.css`，再次遇到相同文件时跳过。验证宿主全局样式文件未被改写。TypeScript 和 Vite 构建通过，测试产物仅包含一份主题定义。完整方案和明暗对比度见[样式系统](./style-system.md)。

## 新验证一 · 三类宿主安装同一份源码

2027-01-01 用 Node 26.14.0、CLI 4.24.1、React 19.3.1、Vite 8.4.6、npm 与本地 HTTP 服务测试。示例由原生按钮、最小标签显示、私有状态函数、真实 Radix 下拉菜单、两个 CSS Module 和项目[主题文件](../registry/weimo/_internal/theme.css)组成。它验证安装和呈现路径，没有实现完整标签树。

| 独立宿主 | 安装方式 | 验证结果 |
| --- | --- | --- |
| 无 Tailwind 的 Vite，`@/parts`，空全局 CSS，预放一个同名按钮 | 先装 `button` 再装 `tree` | 按钮仅写 3 个文件，无新增运行包。树追加 4 个文件，跳过相同主题 |
| CLI 初始化 Base UI / Nova，已有官方 Button | 同时安装 `tree` 与 `button` | 7 个文件落到 `src/components/weimo/`，保留原按钮和主题 |
| CLI 初始化 Radix / Nova，已有官方 Button | 同时安装 `tree` 与 `button` | 7 个文件内容一致。npm 解析中本次菜单分包与 `radix-ui@1.10.1` 引用的同版本菜单去重 |

三组均通过 TypeScript 6.0.3 和 7.1.2 的 `--noEmit` 检查与 Vite 生产构建。开启 `strict`、`noUncheckedIndexedAccess`、`exactOptionalPropertyTypes` 和 `verbatimModuleSyntax`，`skipLibCheck` 开启。新增直接运行包只有 `@radix-ui/react-dropdown-menu`，实际解析为 2.3.3。已核对原按钮、全局 CSS、TS / Vite 配置、来源配置在执行 add 前后不变，产物内主题的 `--wm-action` 声明只有一份。

**弹层实测。** 三组构建产物分别在 Chrome 和 Playwright WebKit 打开。外层橙蓝浅色，局部蓝色深色，菜单挂在局部主题内的独立容器。键盘打开菜单，在打开状态切换局部品牌和明暗，菜单与树的前景色保持一致、外层按钮不变，Esc 回焦触发器。此实验只验证挂载、继承和回焦，嵌套弹层、移动端、读屏与 Firefox 仍需成品验收。

**配置反例。** 仅在 `tsconfig.app.json` 配别名时，CLI 曾返回成功并写入字面目录 `@/components`。使用 `--path src/custom` 又会把主题展平为 `src/custom/theme.css`，预演没有显示这项变化。根 TS 配置映射配合 `aliases.components` 才是本项目采用的路径约定。另在手动修改主题后执行 `--diff`，验证能显示差异并保留原文件。

## 新验证二 · 纯导航是否需要加载菜单

保持上面的精简宿主、入口、CSS 和业务条件不变。用运行时参数切换导航与菜单，比较静态导入和模块级 `React.lazy` 搭配 `import()`。对 Vite 产出的每份 JS 单独使用 gzip 9 级压缩后求和，并在 Chrome 新页面核对脚本请求与菜单可打开性。下表包含 React、React DOM 和测试页面，单位 KiB。

| 用法 | 静态导入 | 条件加载 | 变化 |
| --- | ---: | ---: | --- |
| 纯导航 | 99.4，1 个 JS | 67.1，1 个 JS | 少 32.3 KiB |
| 显示操作菜单 | 99.4，1 个 JS | 100.7，2 个 JS | 多 1.3 KiB 和 1 次请求 |

使用[分发文档](./registry-delivery.md)中的最小配置与 `tree` 清单重新构建条件加载样例。先装树、再装按钮、再重复安装树，实际文件数依次为 5、7、7。`row`、`theme`、`tree-state`、`tag-actions` 均无法单独解析。Chrome 的纯导航页面只请求主脚本，启用菜单时才请求另一个脚本。Vite 提示客户端打包时 `"use client"` 指令语义可能不保留，未据此声明 SSR 支持。

两组 CSS 压缩后均为 885 字节。此处对比同一页面的两种加载策略，不能与外置 React 的早期原型直接相减。未测真实网络延时或完整应用的分包效果。

### 故障注入 · 菜单脚本下载失败

在上面的独立宿主中，改用一个带点击计数的导航按钮模拟标签选择。在 Chrome 和 WebKit 中分别拦截菜单分包请求，先操作一次导航，再中断请求。两种实现使用相同的页面、动态导入与测试步骤。

| 处理方式 | 两个浏览器的结果 |
| --- | --- |
| 只用 `Suspense` 展示等待状态，页面没有错误边界，导入失败未处理 | 模块下载失败，测试应用的 React 根内容被清空，导航也不可用 |
| 在私有菜单加载点处理导入失败，显示局部不可用提示 | 点击计数保留为 1，仍能继续点击到 2。取消拦截、手动重载测试页后能再次打开菜单 |

验证范围只包括脚本网络故障。未测试免刷新重试、菜单内部渲染错误或复杂树状态。正式实现不能自动刷新宿主或在每一行重复播报故障。

**首批决策。** 优先验证条件加载。无操作时不发菜单请求，有操作时在首个可用操作位出现就加载，不能等用户点击才开始。不得让异步边界遮住整棵树。若真实页面已共享该模块、菜单明显变慢，或断网使导航不可用，则保留静态方案。行为测试、安装名、清单均无需改变。见[菜单加载和失败处理](./source-architecture.md)。

## 开发与后续选型

| 用途 | 方案 | 原因 |
| --- | --- | --- |
| 组件变体 | 原生属性、有限的 `data-*` 状态与 CSS Modules | 简单变体不引入 CVA、类名助手或运行时主题引擎。多个组件重复出现相同的复杂变体组合时再评估 |
| 样式 | [CSS Modules](https://vite.dev/guide/features#css-modules)、CSS 自定义属性、原生媒体查询 | 保持样式局部化，使用方无需配置 Tailwind 扫描路径、插件或全局重置。要求宿主支持 CSS Modules |
| 视觉元素 | 使用系统字体，少量内置图标用独立 SVG。复杂动效优先 CSS，支持减少动态效果 | 保持单装成本可见，默认不引入动画库、图标全集或运行时样式引擎 |
| 编辑 | 拟采用 [Tiptap](https://tiptap.dev/docs/editor/core-concepts/introduction) 和按需扩展。WDF 作为内容格式，使用独立格式库 `weimo-wdf`，转换仅在写入边界进行 | 只读渲染可独立交付。先验证无损往返、中文输入法、撤销和失败恢复，再冻结编辑选型 |
| 质量保障 | Vitest、Testing Library、Playwright、axe、ESLint 和 Prettier | 纯逻辑、组件行为、真实安装和浏览器行为分层验证，开发工具不会作为组件依赖安装 |
