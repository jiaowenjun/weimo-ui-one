# 阶段 7 · 正式发布准备

**2027-01-02，7.1 和 [7.2 使用环境](./stage-7-environments.md) 已通过本地与远端验收，[7.3 候选](./stage-7-candidate.md) 已通过本机隔离验收，验收工具的远端回归通过。[7.4 发布决策](./stage-7-decision.md)已完成。** 以 `8c569bc` 为起点，先在 `a9cbf16` 更新计划，`ec226d9` 修复共用示例和安装面板。下面列出 23 次逐项验收。`7047662` 补充公开属性和安装说明的自动核对，并将示例实装加入完整验证。

## 7.1 入口复审

按[实施计划](./implementation-plan.md#阶段-7--正式发布准备)核对 [23 个成品入口](../registry.json)。本轮沿用 `0.1.0-preview.7` 作为回退基准。7.1 的代码推送与六项验证见下文。未设置正式地址、创建发布标签或对外发布。

- 对照源码导出、类型和现有交互测试，在各详情页增加默认折叠的 API 说明。属性名由对应的公开 Props 约束。保留原预览和交互，内部模块不增加安装入口。
- 从清单读取单装文件数和直接依赖。命令沿用当前站点的 Registry 地址，包括归档的版本前缀。安装前用 `--dry-run` 检查，已有同名文件时逐项合并。
- 在原版本把按钮示例直接复制到标准 Vite 入口时，TypeScript 报 TS1192，入口期待默认导出。统一让示例默认导出，组件本身继续具名导出。清空目录输入恢复默认路径。
- 运行 `pnpm build` 后用 [pnpm test:examples](../tests/examples.test.ts) 逐项复验。每个入口使用独立的精简宿主、官方 CLI 和实际页面命令，检查预演、实装、重复安装和自定义目录。逐个切换示例，把页面给出的完整代码原样写入 App.tsx，通过严格类型检查和生产构建后，在 Chromium 与 WebKit 挂载。树与路径的联动示例在单装验证后补装另一入口。
- 表内数字为单装写入文件数（含共享文件）和清单列出的直接运行依赖数。示例按页面计，联动源码在两页各验一次。每行对应一个单独验收的提交。

| 入口 | 公开组件 | 文件 / 依赖 | 示例数 | 提交 | 复审核心 |
| --- | --- | ---: | ---: | --- | --- |
| [`button`](../site/ButtonPage.tsx) | `Button` | 4 / 0 | 3 | `19807ac` | 核对表单类型、图标名称与胶囊独立移除。 |
| [`tree`](../site/TreePage.tsx) | `TagTree` | 5 / 1 | 3 | `9c68573` | 核对层级、受控展开、菜单权限与路径联动。 |
| [`breadcrumb`](../site/BreadcrumbPage.tsx) | `TagBreadcrumb` | 3 / 1 | 3 | `49ad562` | 核对两种互斥输入、长路径收纳与联动回调。 |
| [`slider`](../site/SliderPage.tsx) | `Slider` | 3 / 0 | 1 | `24e887b` | 核对步长起点、区间边界、键盘与表单值。 |
| [`switch`](../site/SwitchPage.tsx) | `Switch` | 3 / 0 | 2 | `5b3e0d4` | 核对受控切换、状态文案、原生校验与重置。 |
| [`toolbar`](../site/ToolbarPage.tsx) | `Toolbar` | 3 / 0 | 1 | `5e46c55` | 区分单装示例和按钮、磨砂标签组合，核对焦点循环。 |
| [`menu`](../site/MenuPage.tsx) | `Menu` | 3 / 1 | 1 | `84b6720` | 核对七类菜单项、复选与单选的关闭规则、嵌套弹层。 |
| [`dialog`](../site/DialogPage.tsx) | `Dialog` | 3 / 1 | 1 | `d80e813` | 核对弹层命名、表单提交、保存失败与防重复操作。 |
| [`card`](../site/CardPage.tsx) | `Card` | 3 / 0 | 1 | `242f3cc` | 核对可选插槽、元信息折叠与受控状态。 |
| [`glass-label`](../site/GlassLabelPage.tsx) | `GlassLabel` | 5 / 0 | 1 | `d86aa10` | 核对两种尺寸、底色识别和原生属性边界。 |
| [`animated-number`](../site/AnimatedNumberPage.tsx) | `AnimatedNumber` | 3 / 0 | 1 | `c0fba56` | 核对中断续滚、首帧、格式化及减少动态效果。 |
| [`notice`](../site/NoticePage.tsx) | `Notice` | 5 / 0 | 1 | `dd6de49` | 核对到期回调、进度确认和清空内容后的退场。 |
| [`sidebar`](../site/SidebarPage.tsx) | `Sidebar` | 3 / 0 | 1 | `0d55e75` | 核对 700px 断点、受控关闭、嵌套弹层与焦点恢复。 |
| [`site-shell`](../site/SitePage.tsx) | `SiteShell` | 13 / 1 | 1 | `b967718` | 核对导航接管、标题恢复、局部主题和抽屉断点，修正视口提示及窄屏过渡溢出。 |
| [`mini-site`](../site/SitePage.tsx) | `MiniSite` | 8 / 1 | 1 | `699ae20` | 核对无侧栏单页、可选标题区、主题与文档标题。 |
| [`heatmap`](../site/HeatmapPage.tsx) | `Heatmap` | 4 / 0 | 1 | `38c8cf7` | 核对本地日期、跨周边界、计数归一与受控选中。 |
| [`stats`](../site/StatsPage.tsx) | `Stats` | 5 / 0 | 1 | `5fb9c13` | 核对数值动画、按项格式化、缺失值与混合内容。 |
| [`image-viewer`](../site/ImageViewerPage.tsx) | `ImageViewer` | 10 / 3 | 1 | `1c55a5e` | 区分缩略图预览、内嵌受控模式与拖动开关，核对失败重试。 |
| [`image-uploader`](../site/ImageUploaderPage.tsx) | `ImageUploader` | 13 / 3 | 1 | `86391a2` | 核对受控文件、外部操作、取消信号、失败重试与本地模拟。 |
| [`image-cutout`](../site/ImageCutoutPage.tsx) | `ImageCutout` | 5 / 0 | 1 | `45e3ca7` | 核对跨域要求、容差和羽化边界、状态回调与临时资源。 |
| [`document-view`](../site/DocumentViewPage.tsx) | `DocumentView` | 3 / 1 | 1 | `a53db36` | 核对 WDF 只读边界、有效节点和无效文档诊断。 |
| [`document-card`](../site/DocumentCardPage.tsx) | `DocumentCard` | 15 / 9 | 1 | `cf6fe32` | 区分确认、快捷保存与持久化，核对模式、转换失败和命令引用。 |
| [`composer`](../site/ComposerPage.tsx) | `Composer` | 17 / 9 | 1 | `6baa0a1` | 核对草稿标识、空稿收起、保存失败、受控退场与焦点恢复。 |

## 复验结果

使用 Node.js 26.11.1、pnpm 12.26.0 和官方 shadcn 4.24.1。独立副本从锁文件冻结安装。按套件分组运行 `pnpm check` 覆盖的全部检查，重复运行的用例只统计一次。格式、严格类型检查、Vite 生产构建和 Registry 产物校验均通过。

| 本地检查 | 通过 | 验收内容 |
| --- | ---: | --- |
| `test:registry` | 30 | 清单、交付源码、依赖、内部边界和静态文件 |
| `test:site` | 69 | 站点、组件、主题、键盘、交互、动画与逐页 API 核对 |
| `test:consumer` | 30 | 精简宿主的实装、组合、操作和资源增量 |
| `test:presets` | 46 | Base UI 和 Radix 宿主，核心 8、控件 18、业务 20 |
| `test:examples` | 23 | 29 份示例源码，按页面共 30 次复制、编译和构建，双引擎共 60 次挂载 |
| `test:upgrade` 与 `test:release` | 3 | 双向混装、本地修改保护、版本化地址、文档切换和回退 |
| `test:migration` | 6 | 旧实现反例、磨砂采样、三类宿主的滑块基准 |
| **合计** | **207** | 本地与远端均通过，零失败、零跳过。 |

### 复审发现与处理

- [站点测试](../tests/site.test.ts)读取源码的真实导出和本库声明的属性，包括站点共用选项及文档会话选项。按入口计有 23 个组件、43 个类型和 235 个自有属性。继承的原生属性由类型约束，页面说明常用项。各页在 1280px 与 320px 下用 Chromium 和 WebKit 展开安装区、示例和 API，检查整页宽度、字段和依赖列表。
- [安装说明](../README.md)补齐 23 条单装命令，区分工具栏原生示例与按钮、磨砂标签的组合预览。更正[交付指南](./registry-delivery.md)中的图标依赖与按钮、树组合的 8 个文件。真实安装前后核对项目目录、依赖清单与锁文件。
- `site-shell` 与 `mini-site` 的预览宽度从 1280px 视口切到 320px 时，两个引擎都出现 605px 的预览框超出 268px 容器。原模板的居中弹性布局允许框体收窄。One 在过渡期间加上 `max-width: 100%`，保留 180ms 宽度动画、滑块与重置行为。[逐帧回归](../tests/components/sites.test.ts)确认两页均无溢出。独立示例改用调整视口的提示。
- [验证工作流](../.github/workflows/verify.yml)将示例实装设为独立的 Linux 任务，连同原有主任务、三个预设任务和 macOS 迁移基准共六项。已核对[远端六项任务](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53154577607)。

### 7.1 远端复验

2027-01-01，`8c569bc..fab98f7` 的 27 个提交已推送至 `main`。核对运行提交与各任务日志，实际计数与本地相同。

| 任务 | 通过 |
| --- | ---: |
| [Ubuntu 主任务](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53154577607/job/164601191549) | 132 |
| [核心预设](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53154577607/job/164601191631) | 8 |
| [控件预设](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53154577607/job/164601191713) | 18 |
| [业务预设](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53154577607/job/164601191257) | 20 |
| [示例实装](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53154577607/job/164601191516) | 23 |
| [macOS 迁移基准](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53154577607/job/164601191574) | 6 |

## 7.2 兼容性与辅助功能

[分项记录](./stage-7-environments.md)区分自动化、真实网络、真机和人工听测。23 个入口在三种引擎验证布局和缩放，Chromium、Firefox 逐页进行浅深色 axe 复审。覆盖键盘、触摸、焦点、动效偏好、强制颜色、真实上传和中止。完成 iPhone Safari 中文输入与软键盘检查，Mac VoiceOver 四项听测，以及桌面中文保存验证。桌面未单独捕获 compositionend。未将单台真机或单个读屏工具的结果外推到所有环境。

修复统计与卡片对比度、预览地标和命名、长路径缩放溢出、嵌套菜单连续退出。23 个安装入口不变，6 个条目包含[源码差异](./migration-baseline.md#阶段-72-的有意差异)。完整本地验收按套件计 223 项。7.2 远端结果如下。

### 7.2 远端复验

2027-01-01 将 `fab98f7..4ed90ce` 的 12 个提交推送至 main。2027-01-02 [Verify delivery](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53159929054) 最终成功。逐项按实际执行任务日志计数，未重复计算重跑时沿用的任务。

| 执行任务 | 通过 |
| --- | ---: |
| [Ubuntu 主任务](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53159929054/job/164617937762) | 132 |
| [核心预设](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53159929054/job/164617937894) | 8 |
| [控件预设](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53159929054/job/164617937477) | 18 |
| [业务预设](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53159929054/job/164617937757) | 20 |
| [示例实装与兼容性](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53159929054/job/164617937813) | 23 + 16 |
| [macOS 迁移基准](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53159929054/job/164846858069) | 6 |

合计 223 项通过，测试无失败、取消或跳过。两次 macOS 任务因托管 ARM64 容量不足未分配运行器，未执行测试。仅重跑该任务，第三次成功。期间本机 ARM64 干净克隆另跑 6 项通过，未计入远端总数。经确认在等待重跑期间先做本机候选准备，远端通过后再判定整体结果。

## 7.3 本机候选

[`preview.8` 验收记录](./stage-7-candidate.md)包含来源提交、两版清单摘要、索引与 23 个条目的逐项 HTTP 摘要、隔离部署、用户修改保护和[复验命令](./stage-7-candidate.md#复验方式)。候选从远端通过的 `4ed90ce` 构建，其后至 `b096c9c` 的提交只更新测试和文档。没有对既有快照追加文件。

### 7.3 远端复验

2027-01-02 将 `4ed90ce..b096c9c` 的 7 个提交推送至 main。[Verify delivery](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53235560480) 首次运行六项均成功。逐项核对任务日志，结果如下。

| 执行任务 | 通过 |
| --- | ---: |
| [Ubuntu 主任务](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53235560480/job/164858608995) | 132 |
| [核心预设](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53235560480/job/164858609248) | 8 |
| [控件预设](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53235560480/job/164858609253) | 18 |
| [业务预设](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53235560480/job/164858609260) | 20 |
| [示例实装与兼容性](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53235560480/job/164858609287) | 23 + 16 |
| [macOS 迁移基准](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53235560480/job/164858609446) | 6 |

合计 223 项通过，测试无失败、取消或跳过。Ubuntu 主任务包含 30 项 Registry、69 项站点、30 项消费端、1 项升级和 2 项发布演练。CI 在临时目录生成演练版本。使用两份冻结版本的 23 项单装和 3 项隔离演练在本机单独执行。

## 7.1 至 7.3 的回退基准

- [按历史版本复验](./progress.md#复验升级部署和回退)。用 `3cd7d33` 核对升级、定制保护和宿主 Git 回退。另从 `a835ab5` 提取原站及 Registry，在临时目录使用演练专用版本标识切换两版文档并回切。两份临时快照均通过校验。演练没有覆盖原归档或创建公开版本。
- Douban 与 Biji 保留的两份 `0.1.0-preview.7` 已通过 `--check`。7.1 构建的索引和 23 份 JSON 与两份基准逐字节相同，交付文件去重后共 64 份，直接依赖去重后共 11 项。7.1 未改交付源码、清单和锁文件。
- 两个 `migration/one-stage6` 工作树仍分别位于 Douban `8570ab9` 和 Biji `46bb978`，两份增量备份通过 `git bundle verify`。7.1 只核验应用分支和备份，沿用[阶段 6 应用验收与回退路径](./stage-6-acceptance.md#生产构建和回退)。
- 7.2 重验两份归档和增量备份，另用临时版本号验证 7.2 和原基准间的文档切换、复装与回退。7.3 使用已确认的 4178 本机隔离站和真实归档重复验证。完成后停用临时监听。

## 7.4 发布决策

[验收结论和剩余问题](./stage-7-decision.md)列出 23 个入口的复装、原件回切和应用发布结果。Douban Web 与 Biji WDF 测试站已上线 `preview.7` 源码。保留本机 `preview.8`。后续正式来源、版本、路径与公网缓存验证见[首版发布记录](./registry-release.md)。

### 7.4 远端复验

2027-01-02 将 `b096c9c..83c2078` 的 6 个提交推送至 main。[Verify delivery](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53238907207) 首次运行全部通过。按任务日志核对，Ubuntu 主任务 132 项、核心预设 8 项、控件预设 18 项、业务预设 20 项、示例实装与兼容性 39 项、macOS 迁移基准 6 项，共 223 项，无失败、取消或跳过。此记录对应 7.4 的发布决策。[0.1.0 发布源码](https://github.com/jiaowenjun/weimo-ui-one/tree/v0.1.0)另增 1 项正式子路径回归，六项 CI 共 224 项通过。
