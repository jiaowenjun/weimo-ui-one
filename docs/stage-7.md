# 阶段 7 · 正式发布准备

## 7.1 入口复审

按[实施计划](./implementation-plan.md#阶段-7--正式发布准备)核对 [23 个成品入口](../registry.json)。本轮沿用 `0.1.0-preview.7` 作为回退基准。发布地址、版本号、标签、推送及正式对外发布均不在本轮操作范围内。

- 对照源码导出、类型和现有交互测试，在各详情页增加默认折叠的 API 说明。属性名由对应的公开 Props 约束。保留原预览和交互，内部模块不增加安装入口。
- 从清单读取单装文件数和直接依赖。命令沿用当前站点的 Registry 地址，包括归档的版本前缀。安装前用 `--dry-run` 检查，已有同名文件时逐项合并。
- 在原版本把按钮示例直接复制到标准 Vite 入口时，TypeScript 报 TS1192，入口期待默认导出。统一让示例默认导出，组件本身继续具名导出。清空目录输入恢复默认路径。
- 运行 `pnpm build` 后用 [pnpm test:examples](../tests/examples.test.ts) 逐项复验。每个入口使用独立的精简宿主、官方 CLI 和实际页面命令，检查预演、实装、重复安装和自定义目录。逐个切换示例，把页面给出的完整代码原样写入 App.tsx，通过严格类型检查和生产构建后，在 Chromium 与 WebKit 挂载。树与路径的联动示例在单装验证后补装另一入口。
- 表内数字为单装写入文件数（含共享文件）和清单列出的直接运行依赖数。示例按页面计，联动源码在两页各验一次。每行对应一个单独验收的提交。

| 入口 | 公开组件 | 文件 / 依赖 | 示例数 | 复审核心 |
| --- | --- | ---: | ---: | --- |
| [`button`](../site/ButtonPage.tsx) | `Button` | 4 / 0 | 3 | 核对表单类型、图标名称与胶囊独立移除。 |
| [`tree`](../site/TreePage.tsx) | `TagTree` | 5 / 1 | 3 | 核对层级、受控展开、菜单权限与路径联动。 |
| [`breadcrumb`](../site/BreadcrumbPage.tsx) | `TagBreadcrumb` | 3 / 1 | 3 | 核对两种互斥输入、长路径收纳与联动回调。 |
| [`slider`](../site/SliderPage.tsx) | `Slider` | 3 / 0 | 1 | 核对步长起点、区间边界、键盘与表单值。 |
| [`switch`](../site/SwitchPage.tsx) | `Switch` | 3 / 0 | 2 | 核对受控切换、状态文案、原生校验与重置。 |
| [`toolbar`](../site/ToolbarPage.tsx) | `Toolbar` | 3 / 0 | 1 | 区分单装示例和按钮、磨砂标签组合，核对焦点循环。 |
| [`menu`](../site/MenuPage.tsx) | `Menu` | 3 / 1 | 1 | 核对七类菜单项、复选与单选的关闭规则、嵌套弹层。 |
| [`dialog`](../site/DialogPage.tsx) | `Dialog` | 3 / 1 | 1 | 核对弹层命名、表单提交、保存失败与防重复操作。 |
| [`card`](../site/CardPage.tsx) | `Card` | 3 / 0 | 1 | 核对可选插槽、元信息折叠与受控状态。 |
| [`glass-label`](../site/GlassLabelPage.tsx) | `GlassLabel` | 5 / 0 | 1 | 核对两种尺寸、底色识别和原生属性边界。 |
| [`animated-number`](../site/AnimatedNumberPage.tsx) | `AnimatedNumber` | 3 / 0 | 1 | 核对中断续滚、首帧、格式化及减少动态效果。 |
| [`notice`](../site/NoticePage.tsx) | `Notice` | 5 / 0 | 1 | 核对到期回调、进度确认和清空内容后的退场。 |
| [`sidebar`](../site/SidebarPage.tsx) | `Sidebar` | 3 / 0 | 1 | 核对 700px 断点、受控关闭、嵌套弹层与焦点恢复。 |
| [`site-shell`](../site/SitePage.tsx) | `SiteShell` | 13 / 1 | 1 | 核对导航接管、标题恢复、局部主题和抽屉断点，修正视口提示及窄屏过渡溢出。 |
| [`mini-site`](../site/SitePage.tsx) | `MiniSite` | 8 / 1 | 1 | 核对无侧栏单页、可选标题区、主题与文档标题。 |
| [`heatmap`](../site/HeatmapPage.tsx) | `Heatmap` | 4 / 0 | 1 | 核对本地日期、跨周边界、计数归一与受控选中。 |
| [`stats`](../site/StatsPage.tsx) | `Stats` | 5 / 0 | 1 | 核对数值动画、按项格式化、缺失值与混合内容。 |
| [`image-viewer`](../site/ImageViewerPage.tsx) | `ImageViewer` | 10 / 3 | 1 | 区分缩略图预览、内嵌受控模式与拖动开关，核对失败重试。 |
| [`image-uploader`](../site/ImageUploaderPage.tsx) | `ImageUploader` | 13 / 3 | 1 | 核对受控文件、外部操作、取消信号、失败重试与本地模拟。 |
| [`image-cutout`](../site/ImageCutoutPage.tsx) | `ImageCutout` | 5 / 0 | 1 | 核对跨域要求、容差和羽化边界、状态回调与临时资源。 |
| [`document-view`](../site/DocumentViewPage.tsx) | `DocumentView` | 3 / 1 | 1 | 核对 WDF 只读边界、有效节点和无效文档诊断。 |
| [`document-card`](../site/DocumentCardPage.tsx) | `DocumentCard` | 15 / 9 | 1 | 区分确认、快捷保存与持久化，核对模式、转换失败和命令引用。 |
| [`composer`](../site/ComposerPage.tsx) | `Composer` | 17 / 9 | 1 | 核对草稿标识、空稿收起、保存失败、受控退场与焦点恢复。 |
