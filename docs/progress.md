# 开发进度与 Mac 换机指南

2027-01-02 · `main` · [正式发布记录](./registry-release.md) · [阶段 7 发布准备](./stage-7.md) · [阶段 6 整体验收](./stage-6-acceptance.md) · [阶段 4 整体验收](./stage-4.md) · [阶段 3 应用试接](./stage-3.md)

**[One Registry 0.1.0](https://weimo.ink/one/) 已正式发布。** [接入指南](https://weimo.ink/one/guide/)和[版本索引](https://weimo.ink/one/r/0.1.0/registry.json)已上线。7.4 的 6 个提交在 [`83c2078` 六项 CI](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53238907207) 通过 223 项测试。发布源码 [`ed87c21` 六项 CI](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53240609953) 通过 224 项，标签为 [v0.1.0](https://github.com/jiaowenjun/weimo-ui-one/tree/v0.1.0)。23 个入口已完成公网实装、重复安装和宿主操作。

本机原件为 `test-results/stage-7/first-public/archive/0.1.0/`。保留完整 dist、清单和[独立摘要](./registry-release.md#冻结版本和复验)，使用包含 `3eed93a` 的验收工具复验。后续发布另建版本，保留旧安装地址。

从 `4ed90ce` 冻结的本机候选保存在 `test-results/stage-7/7.3/archive/0.1.0-preview.8/`，仅在验收期间提供 `http://127.0.0.1:4178/r/0.1.0-preview.8/`。换机时单独转移正式版原件、候选原件和两份回退归档，用 `83c2078` 的代码按[复验方式](./stage-7-candidate.md#复验方式)核验本机候选。已有[六个条目的内容变化](./migration-baseline.md#阶段-72-的有意差异)，两款应用未升级到候选。

[Douban Web](https://weimo.ink/douban/) 和 [Biji WDF 测试站](https://weimo.ink/biji-wdf/) 已升级到 One 0.1.0。[One `053f221` 六项 CI](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53248948394) 首轮 224 项通过。Douban 和 Biji 的 main 已分别快进到 `dfd2295` 和 `d90a9a2`，52 组应用对照通过。Biji 普通版已本机验收，线上 `/biji/` 仍运行旧协议。未切换后端或数据库。

**[应用上线与恢复](./app-upgrade-0.1.0.md#上线与恢复)**　保留两份 `preview.7` 原始归档和[应用备份](#阶段-6-交接)，本地 `migration/one-stage6` 仍指向 `8570ab9`、`46bb978`。升级工作树分别为 `../weimo-douban-one-010` 和 `../weimo-biji-one-010`。新克隆可直接检出两款应用对应的主线提交。离线换机另行转移 `test-results/one-0.1.0/` 的增量备份、签名包、日志和截图，见[换机与回退](./app-upgrade-0.1.0.md#换机与回退)。

## 阶段 8.1 发布收尾与工程稳定性

- [实施计划](./implementation-plan.md#81-发布收尾与工程稳定性)以 [`f57c3c7` 的 224 项](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53250958898)为基准。正式索引与归档逐字节相同，23 个名称与清单和 README 命令一致。正式版及两份 `preview.7` 归档均通过 `pnpm snapshot … --check`。没有改写标签或线上文件。
- [六项任务分工](#验收与定位)保持原来的平台、超时与独立构建。原 Ubuntu 主任务曾耗时 [14 分 35 秒](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53242373872/job/164880420409)。展开脚本逐项对照，只有升级、发布两条命令移动。工作流通过 actionlint，核心预设任务的新组合在干净副本通过 12 项。[`0e2e63b` 的推送验证](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53253873743)六项首次运行全部通过。224 条测试名与出现次数匹配，失败、跳过、取消均为 0。Ubuntu 主任务从基准的 10 分 25 秒降至 9 分 26 秒，最长任务为业务预设 11 分 51 秒。
- pnpm 按系统、架构、`package.json` 和锁文件缓存 store。Linux 各任务另存临时宿主的 npm 下载缓存，键包含 Node 主版本、任务、清单和宿主创建逻辑。每次仍执行冻结安装和真实 CLI，缺包可联网获取。缓存不含 `node_modules`、浏览器、凭据、生产目录和验收归档。
- 本机两个空目录分别冷装和复用缓存安装。pnpm 首次下载 345 个包，第二次复用 345 个。精简 npm 宿主两次生成的锁文件一致。首次远端写入两份 pnpm 和五份 npm 缓存。五个 Linux 任务同时尝试保存同一份 store，先完成的核心预设保存成功，其余四项报告重复写入警告。后续按平台只指定一个写入任务。所有任务均可读取，未命中时仅核心预设与 macOS 在冻结安装成功后保存对应平台的 store。若怀疑缓存异常，可在 Actions 清除对应键后复验。恢复原工作流可从 `f57c3c7` 取回 `.github/workflows/verify.yml`，无需切换 Registry。

## 阶段 8.2 Home

**[Home](https://weimo.ink/) 已上线。** [One 的三个验收提交](https://github.com/jiaowenjun/weimo-ui-one/compare/43f9ce3...8e4da44)已推送至 main，本轮未查询 Actions。Home 的四个提交已快进合入 [main 的 `4e5043a`](https://github.com/jiaowenjun/weimo-home/commit/4e5043ae20f18343acc552db502f37a5cec0ce54)。2027-01-02 13:59（北京时间）切换独立首页。两种浏览器的新版 8 张公网截图与干净构建一致。保留 `d67a34a` 及旧指纹资源，见[上线与回退](./stage-8-home.md#上线与回退)。

保留同级工作树 `../weimo-home-one-010` 与本地 `migration/one-0.1.0` 分支。新克隆可直接检出两个版本。换机时另行转移 `test-results/stage-8/8.2/` 的两个 bundle 与 `test-results/stage-8/8.2-release/` 的签名制品、上线检查及浏览器报告。

## 在另一台 Mac 启动

7.4 应用复验日志、签名静态包与 One 增量备份位于本机 `test-results/stage-7/7.4-20270102-103826/`，不随 Git 克隆传输。`one-7.4.bundle` 的前置提交是 `b096c9c`。

换机前运行 `git status -sb` 和 `git log --oneline origin/main..HEAD`。仅保存在本机的提交不会出现在新克隆中。对照本页时确认 `registry.json` 已列出二十三个成品。

**日常开发、构建和完整验收只需克隆 `weimo-ui-one`。** 对照原版组件时再克隆旧仓库 `weimo-ui`，其中已包含 Core、TagTree 等子项目。阶段 3 的试接和阶段 6 的应用验收另需对应应用，见文末。

准备 Git、Node.js（含 npm）和 pnpm。以 [package.json](../package.json) 的版本声明为准。阶段 3 在 Apple Silicon 上使用 Node.js 26.11.1、npm 11.20.0 和 pnpm 12.26.0，原阶段 2 的 Node.js 26.14.0 和 npm 11.21.3 也已通过当时的验收。若未安装 pnpm，可用 `npm install --global pnpm@12.26.0`。

```sh
git clone https://github.com/jiaowenjun/weimo-ui-one.git
cd weimo-ui-one
git log -2 --oneline
pnpm install --frozen-lockfile
pnpm exec playwright install chromium firefox webkit
pnpm build
pnpm check:registry
pnpm preview --host 127.0.0.1 --port 4173 --strictPort
```

打开 [标签树](http://127.0.0.1:4173/components/tree/)、[标签面包屑](http://127.0.0.1:4173/components/breadcrumb/) 或 [按钮](http://127.0.0.1:4173/components/button/)。展开「按需安装」可复制当前站点的命令并核对文件数和依赖。「使用示例」可修改组件目录并复制 `App.tsx`，「API」列出公开类型和属性。试装时保持预览服务运行，在已初始化 shadcn 的**宿主项目**里执行命令。端口被占用时改用空闲端口，命令以站点显示为准。

日常开发用 `pnpm dev`。本机开发服务使用 5173 端口时可直接打开[滑块](http://127.0.0.1:5173/components/slider/)、[开关](http://127.0.0.1:5173/components/switch/)、[浮动工具栏](http://127.0.0.1:5173/components/toolbar/)、[操作菜单](http://127.0.0.1:5173/components/menu/)、[操作对话框](http://127.0.0.1:5173/components/dialog/)、[内容卡片](http://127.0.0.1:5173/components/card/)、[磨砂标签](http://127.0.0.1:5173/components/glass-label/)、[滚动数字](http://127.0.0.1:5173/components/animated-number/)、[顶栏通知](http://127.0.0.1:5173/components/notice/) 或[侧边栏](http://127.0.0.1:5173/components/sidebar/)。站点热更新后，若要让安装结果也包含最新源码，在另一个终端执行 `pnpm build:registry`。生产预览读取 `dist/`，变更后重新 `pnpm build` 并刷新。切换机器时重新安装依赖和浏览器，构建产物由源码生成。

阶段 5 首组页面可直接查看[应用布局](http://127.0.0.1:5173/components/site-shell/)、[轻量页面](http://127.0.0.1:5173/components/mini-site/)、[日期热力图](http://127.0.0.1:5173/components/heatmap/)和[统计组](http://127.0.0.1:5173/components/stats/)。

图片组件预览包括[图片查看](http://127.0.0.1:5173/components/image-viewer/)、[图片上传](http://127.0.0.1:5173/components/image-uploader/)和[图片去底色](http://127.0.0.1:5173/components/image-cutout/)。上传示例使用本地模拟，文件留在浏览器。

文档组件预览包括[document-view](http://127.0.0.1:5173/components/document-view/)、[document-card](http://127.0.0.1:5173/components/document-card/)、[composer](http://127.0.0.1:5173/components/composer/)。

## 当前可用范围

| 入口 | 实现与示例 | 复核重点 |
| --- | --- | --- |
| `button` | [Button](../registry/weimo/button.tsx) · [预览](../site/ButtonPage.tsx) | 文本、图标与胶囊共用入口。检查禁用、移除、磨砂背景与降级 |
| `tree` | [TagTree](../registry/weimo/tree.tsx) · [状态计算](../registry/weimo/_internal/tree-state.ts) · [分面](../site/examples/facets.tsx) | 按 `children` 定层级。受控展开等待宿主回传，选中项的祖先保持可见。纯导航不请求行菜单 |
| `breadcrumb` | [TagBreadcrumb](../registry/weimo/breadcrumb.tsx) · [联动](../site/examples/linked.tsx) | 上级返回完整路径，省略菜单保留中间层级，非路径层级使用 `items` |
| `slider` | [Slider](../registry/weimo/slider.tsx) · [示例](../site/examples/slider.tsx) | 步长、禁用、表单、鼠标或触摸拖动、打断动画 |
| `switch` | [Switch](../registry/weimo/switch.tsx) · [表单](../site/examples/switch-form.tsx) | 状态文字、空格与回车、约束校验、受控重置 |
| `toolbar` | [Toolbar](../registry/weimo/toolbar.tsx) · [示例](../site/examples/toolbar.tsx) | 三槽、点击穿透、方向键、操作移除后焦点、窄屏滚动 |
| `menu` | [Menu](../registry/weimo/menu.tsx) · [示例](../site/examples/menu.tsx) | 独立命令、选择状态、子菜单、逐层 Esc 和窄屏碰撞 |
| `dialog` | [Dialog](../registry/weimo/dialog.tsx) · [示例](../site/examples/dialog.tsx) | 嵌套焦点、换肤、提交防重、失败留值和晚到响应 |
| `card` | [Card](../registry/weimo/card.tsx) · [示例](../site/examples/card.tsx) | 标题、操作、附加信息和底栏均可省略，支持受控折叠。 |
| `glass-label` | [GlassLabel](../registry/weimo/glass-label.tsx) · [示例](../site/examples/glass-label.tsx) | 按底图切换前景，sm 用于工具栏，lg 用于页面标题。 |
| `animated-number` | [AnimatedNumber](../registry/weimo/animated-number.tsx) · [示例](../site/examples/animated-number.tsx) | 实时更新、中断续滚、负数与小数格式。 |
| `notice` | [Notice](../registry/weimo/notice.tsx) · [示例](../site/examples/notice.tsx) | 短消息定时收起、进度确认与常驻错误。 |
| `sidebar` | [Sidebar](../registry/weimo/sidebar.tsx) · [示例](../site/examples/sidebar.tsx) | 700px 切换布局、左滑、焦点与滚动恢复、嵌套菜单。 |
| `site-shell` | [SiteShell](../registry/weimo/site-shell.tsx) · [示例](../site/examples/site-shell.tsx) | 自定义导航、三态主题、通知让位和跨断点保留草稿。 |
| `mini-site` | [MiniSite](../registry/weimo/mini-site.tsx) · [示例](../site/examples/mini-site.tsx) | 独立标题区、全宽内容、可选主题和三个顶栏插槽，不含侧栏。 |
| `heatmap` | [Heatmap](../registry/weimo/heatmap.tsx) · [示例](../site/examples/heatmap.tsx) | 13 周本地日期、五档色阶、受控选择、悬停与键盘提示。 |
| `stats` | [Stats](../registry/weimo/stats.tsx) · [示例](../site/examples/stats.tsx) | 按项格式化、滚动更新和调序，缺失值与零值分开显示。 |
| `image-viewer` | [ImageViewer](../registry/weimo/image-viewer.tsx) · [示例](../site/examples/image-viewer.tsx) | 三种展示模式、指针平移、弹层、重试和键盘回焦。 |
| `image-uploader` | [ImageUploader](../registry/weimo/image-uploader.tsx) · [示例](../site/examples/image-uploader.tsx) | 选择、粘贴、拖放、同名文件、取消重试、过期结果和预览释放。 |
| `image-cutout` | [ImageCutout](../registry/weimo/image-cutout.tsx) · [示例](../site/examples/image-cutout.tsx) | 四角取色、明暗切换、无效图、跨域授权、缓存与释放。 |
| `document-view` | [DocumentView](../registry/weimo/document-view.tsx) · [示例](../site/examples/document-view.tsx) | 六级标题、换行、引用、列表编号、无效数据定位和只读安装范围。 |
| `document-card` | [DocumentCard](../registry/weimo/document-card.tsx) · [示例](../site/examples/document-card.tsx) | 受控与非受控、格式往返、取消恢复、保存失败、撤销和窄屏变形。 |
| `composer` | [Composer](../registry/weimo/composer.tsx) · [示例](../site/examples/composer.tsx) | 空白新建、中文组词、重试、保存落位、收起和再次创建。 |

仅通过官方 shadcn CLI 分发。[registry.json](../registry.json) 是安装清单，`registry/weimo/` 是站点和安装共用的源码。行、标签操作、弹层内部部件、进度环、底图采样和共享主题随所属组件交付。独立命令使用 `menu`，无需为了标签树预装它。[阶段 4 的三项控件、四项展示组件和侧边栏](./stage-4.md)各自可以单装，无新增运行包。Agent、OCR 及下载的调研项目源码均不在交付范围。

**视觉复核**　在深浅主题下选择「研究 / 论文 / 已发表」，移开指针。三级行缩进 42px，圆角 8px，只有一层中性底色，左侧无亮条。点击面包屑「研究」可返回上级。窗口宽度低于 700px 时检查侧栏与遮罩同步进退。站点沿用 Core 的简洁预览卡，说明和源码默认收起。

## 验收与定位

- 完整复验运行 `pnpm check`，需访问 npm 和 shadcn 预设服务。[0.1.0 发布后主线](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53250958898)共 224 项，含 46 项预设安装、23 项示例实装和 16 项兼容性检查。单独复验所有复制示例可用 `pnpm build && pnpm test:examples`。安装测试会从 `dist/r` 读取条目，运行期间不要在同一目录重新构建。应用浏览器验收另需两款应用的源码及对应基线。
- 单独运行兼容性检查用 `pnpm build && pnpm test:compat`。在 macOS 上会为 Firefox 子进程创建独立的临时目录，避免受限终端访问个人配置时出现 `Could not find profile folder`。测试完成后关闭浏览器并清理目录。自动测试不能代替[真机、输入法与听测](./stage-7-environments.md)。
- 历史验收中，阶段 4 的 110 项在 [GitHub Actions](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53110229689) 通过。阶段 5 首组的[本地 137 项复验](./stage-5.md#首组交付复验)通过。首组四个提交已推送至 `main`，`6b4e4cb` 的 [GitHub Actions 五项任务](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53114534429)全部通过。图片组完成后，[本机 157 项复验](./stage-5.md#图片组交付复验)通过。图片组三个提交已推送至 `main`，`7bc90d2` 的 [GitHub Actions 五项任务](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53117165868)全部通过。文档组完成后，[本机 177 项复验](./stage-5.md#阶段-5-整体验收)通过。三个提交推送至 `main` 后，`5c6bac5` 的 [GitHub Actions 五项任务](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53121814595)全部通过。
- 快速复验运行 `pnpm build && pnpm check:registry && pnpm test:site`。只排查弹层时，构建后运行 `node --test tests/components/overlays.test.ts`，独立安装另跑 `node --test --test-name-pattern="menu|dialog" tests/consumer/controls.test.ts`。展示组使用 `node --test tests/components/display.test.ts`，再用 `node --test --test-name-pattern="card|glass-label|animated-number|notice" tests/consumer/controls.test.ts` 测单装。只复验侧栏时，构建后执行 `node --test tests/components/sidebar.test.ts tests/site.test.ts` 和 `node --test --test-name-pattern=sidebar tests/consumer/controls.test.ts`。嵌套菜单另跑 `pnpm test:release`。只排查选中行和路径时，构建后运行 `node --test tests/components/tags.test.ts`。
- 单独检查业务组件时，构建后运行 `node --test tests/components/sites.test.ts tests/components/statistics.test.ts tests/components/images.test.ts tests/components/documents.test.ts`，再运行 `node --test --test-name-pattern="site-shell|mini-site|heatmap|stats|image-|document-|composer" tests/consumer/controls.test.ts` 和 `pnpm test:presets:business`。
- Linux WebKit 冷启动时可能在第一次悬停前等待稳定帧超时。`test:site` 逐文件执行，首个文本按钮悬停最多等待 15 秒。Chromium 磨砂回归分别模拟「降低透明度」开启和关闭，核对不透明底色和正常磨砂前景。
- [CI](../.github/workflows/verify.yml) 保持六项任务各自构建，Linux 五项合起来覆盖 `pnpm check:delivery`。主任务执行格式、清单、站点与精简宿主检查（129 项）。核心预设任务运行 `pnpm test:presets:core`、`pnpm test:upgrade`、`pnpm test:release`（8 + 1 + 3 项）。控件和业务预设各 18、20 项。示例与兼容性合计 39 项，另装 Firefox。macOS 执行 `pnpm test:migration`（6 项）。滑块截图基准采自 macOS。Linux WebKit 对比浅色 0 值截图时出现 20 个差异像素，超过 12 个的上限。保留原图和阈值，在采集平台复验。Mac 本地仍可用 `pnpm check` 一次跑完。
- [阶段 2 记录](./migration-baseline.md#阶段-2-的标签导航验收)与[阶段 3 记录](./stage-3.md)包含安装增量、行为差异与回退方式。[交付契约](./registry-delivery.md)说明如何核对实际落盘文件。CLI 退出成功后仍需确认文件和导入路径。
- 仓库已包含[复验基准](../tests/migration/golden/)。原机的 `.backups/`、调研项目源码及应用构建未上传。

## 对照原版 Core 和 TagTree（可选）

旧仓库的 [`4ddb134`](https://github.com/jiaowenjun/weimo-ui/commit/4ddb1349c09f126546eab33dc0ffc31cd4d46c37) 已推送到 GitHub 的 `main`，包含 Core 的 shadcn Registry 构建与校验脚本。为复现阶段 0 基准，请固定到这次提交。以下命令在 One 根目录的另一个终端执行，适用于尚无同级 `weimo-ui` 目录的机器。

```sh
git clone https://github.com/jiaowenjun/weimo-ui.git ../weimo-ui
cd ../weimo-ui
git switch --detach 4ddb1349c09f126546eab33dc0ffc31cd4d46c37
pnpm install --frozen-lockfile
pnpm --filter weimo-ui-core test:registry
pnpm --filter weimo-ui-core-site... --filter weimo-ui-tagtree-site... build
```

旧仓库使用 pnpm 12.15.0。若已有旧仓库且有本地改动，可在 One 根目录执行 `git -C ../weimo-ui fetch origin main` 和 `git -C ../weimo-ui worktree add --detach ../weimo-ui-4ddb134 4ddb1349c09f126546eab33dc0ffc31cd4d46c37`，进入 `../weimo-ui-4ddb134` 后从安装依赖这一步继续。

在两个终端中进入旧仓库根目录，分别运行 `pnpm --filter weimo-ui-core-site dev` 和 `pnpm --filter weimo-ui-tagtree-site dev`，即可打开 [Core 原站](http://localhost:4176/weimo-ui/core/) 和 [TagTree 原站](http://localhost:4177/weimo-ui/tagtree/)。Core 的 29 个条目位于 `packages/weimo-ui-core/site/public/r/`。One 的安装清单独立维护，见 [registry.json](../registry.json)。

从公开仓库重新克隆后，已验证两个原站均可构建，Core 的 29 个条目通过校验，Core 与 TagTree 的 6 个文件摘要均与 [versions.json](../tests/migration/golden/versions.json) 中的 `sources` 一致。若要[完整复采](./migration-baseline.md#重放与复采)，还需按采集脚本约定准备同级 `weimo-ui`、`weimo-douban`、`weimo-biji`、`weimo` 及其构建产物。

## 复验升级、部署和回退

在 One 根目录执行。普通 `pnpm check` 会自动使用临时兼容样例，浅克隆也能运行。使用完整 Git 历史时分两组复核。升级测试需要树的真实样式差异，取 `3cd7d33`。阶段 7 的回切对照取 `preview.7` 对应的 `a835ab5`，验证文档新旧切换和 23 项安装内容。7.1 与原版相同，7.2 仅 6 个条目变化。此前阶段 6 的版本化快照对照取 `5c6bac5`。阶段 5 的版本化快照取 `3621e39` 的十三个入口，与当前二十三个入口对照。只复验文档组时取 `7bc90d2`（二十项），阅读、读写和新建的单项基线分别为 `7bc90d2`、`736f2c6` 和 `843733a`。只复验图片组时取 `6b4e4cb`（十七项）。若只检查展示组，可将快照基线换为 `92d843e`（八项）。逐项对照时，图片查看、上传与去底色的上一版分别为 `6b4e4cb`、`4469fb4` 和 `23f2eb8`。通知的上一版为 `9d2078e`（十一项），侧栏的上一版为 `25e9502`（十二项）。

```sh
pnpm build
upgrade="$(mktemp -d)"
previous="$(mktemp -d)"
archive="$(mktemp -d)"
git archive a835ab5 site registry registry.json | tar -xf - -C "$previous"
git archive 3cd7d33 registry registry.json | tar -xf - -C "$upgrade"
WEIMO_PREVIOUS="$upgrade" pnpm test:upgrade
WEIMO_PREVIOUS="$previous" WEIMO_ARCHIVE="$archive" pnpm test:release
pnpm snapshot 0.1.0-preview.1 "$archive" --check
pnpm snapshot 0.1.0-preview.2 "$archive" --check
```

每次用新的归档目录。保留两版 dist 和各自的 manifest.json，勿提交构建结果。阶段 3 原始演练步骤见[历史记录](./stage-3.md)。常规开发以最新 main 为准。演练不向外部上传产物。完整分发与回退方式见[交付规则](./registry-delivery.md#6-版本快照与首次发布演练)。

## 复查两个应用（可选）

本机两条 `trial/one-stage3` 分支分别在 Douban 的 `06b9cd7` 与 Biji 的 `cdd3f37`。两端均未推送。可从 One 运行 `git -C ../weimo-douban worktree list` 和 `git -C ../weimo-biji worktree list` 查找工作树。应用的试接代码不随 One 下载。换机若要保留原试接改动，需另行转移这两条本地分支。只需复查基准时按下列步骤准备原版。

在 One 根目录，仅对缺失的同级仓库执行 clone。已有仓库先检查分支、远端和未提交改动。下面在新目录检出原版，避免切换应用当前工作区。

```sh
git clone https://github.com/jiaowenjun/weimo-douban.git ../weimo-douban
git clone https://github.com/jiaowenjun/weimo-biji.git ../weimo-biji
trials="$(mktemp -d)"
git -C ../weimo-douban worktree add --detach "$trials/weimo-douban" 5a68873b677002b6452b901638eab5615e57a210
git -C ../weimo-biji worktree add --detach "$trials/weimo-biji" c8298205343ef35e13fedda77b82b36e29e84bc4
node scripts/trials/baseline.ts "$trials"
```

1. Douban 在 frontend/web 使用 pnpm 12.5.1，冻结锁文件安装后运行 `pnpm build && pnpm test`。Biji 在仓库根使用 pnpm 11.9.0，冻结锁文件安装后运行 `pnpm --filter biji-react build && pnpm --filter biji-react test`。分开保存原版和试接版的生产目录。
2. 新试接在独立分支进行。按[应用记录](./stage-3.md)设置别名和 components.json，用文档站复制的官方 CLI 命令先预演，再实装。两端都装树，Douban 再装按钮。保持现有控制器与布局，按各自新锁文件重装复测。要恢复原版可从上面两个基准提交另建工作树。
3. 运行[生产页面对照脚本](./stage-3.md#同一操作的前后对照)，复核触摸、键盘、权限、请求、体积和焦点。接口由本地固定数据提供。后续实测见[正式站点缓存](./registry-release.md)与[读屏记录](./stage-7-environments.md)。

## 阶段 6 交接

Douban 使用同级工作树 `../weimo-douban-one`，本地分支 `migration/one-stage6` 已升级至 `8570ab9`。换机转移 `test-results/stage-6/douban-preview7.bundle`，前置为 `5a68873`。退回上次 One 版本用 `aca3274`，退出整个迁移用 `5a68873`。旧 `douban.bundle` 只到 `aca3274`，不要覆盖新版。见[升级、浏览器对照和备份说明](./stage-6.md#douban-升级到-preview7)。

Biji 使用同级工作树 `../weimo-biji-one`，本地分支 `migration/one-stage6` 已升级至 `46bb978`。换机转移 `test-results/stage-6/biji-preview7.bundle`，前置为 `c829820`，包含阶段 6 时尚未推送的 4 个前置提交和 17 个迁移提交。退回上次 One 版本用 `3e6efc1`，退出整个迁移用 `d262f61`。旧 `biji.bundle` 只到 `3e6efc1`。原工作树中未提交的 Skyline 私有配置不在备份内，勿覆盖。见[双版本复验与恢复步骤](./stage-6-biji.md#biji-升级到-preview7)。

One 的 `5fe3b4c` 记录 Douban 迁移，`78cbd26` 修复 document-card 延迟首帧和几何过渡，`d0ad7e8` 至 `3b9173f` 记录 Biji 迁移，`09014ea` 记录整体验收。按钮引用修复 `a835ab5`、Douban 升级记录 `86e99be`、Biji 回焦脚本 `05101fb` 和双版本验收记录 `554977a` 均已推送。新克隆可直接用 `a835ab5` [重建快照](./stage-6.md#安装与验收)，用 `554977a` [复验两款应用](./stage-6-acceptance.md#preview7-整体复验)。旧 `one-preview7.bundle` 和 `one-biji-preview7.bundle` 仅作历史备份。

**恢复顺序**　两款应用的新版提交均可从 GitHub 获取。先核对 One 源码和应用提交。离线恢复时可按验收记录从增量包导入已有前置历史的应用仓库。使用独立工作树复验，保留原主线、试接分支和未提交文件。

```sh
git show -s --oneline 5c6bac5 d0ad7e8 e1eaac4 3b9173f 09014ea a835ab5 86e99be 05101fb 554977a
git -C ../weimo-douban bundle verify "$PWD/test-results/stage-6/douban-preview7.bundle"
git -C ../weimo-biji bundle verify "$PWD/test-results/stage-6/biji-preview7.bundle"
```

两份应用备份都不随 One 克隆下载。Biji 的 `c829820` 是导入前置提交，回退时使用 `d262f61`。应用合并、推送、生产部署和正式发布 Registry 均需另行确认。
