# 阶段 3 · 真实应用试接与首次发布演练

2027-01-01 · [实施计划](./implementation-plan.md) · [迁移基准](./migration-baseline.md)

## 换机复验

One 从干净的 `main` 快进检查开始。远端与本地均为 `3cd7d33`，包含阶段 2 的 `9f321d7` 及跨平台测试修复 `fb70710`。同级 `weimo-ui` 为 `4ddb134`，仅作对照。Apple Silicon 上使用 Node 26.11.1、npm 11.20.0、pnpm 12.26.0、锁定的 shadcn 4.24.1、Chromium 159.0.8154.6 与 WebKit 27.2。锁文件安装后通过类型检查、生产构建和 Registry 比对。公开索引只有 `button`、`tree`、`breadcrumb`。

首次运行消费者测试时，npm 从本机旧缓存读取包元数据，无法解析 `@types/react@19.3.4`。为验收指定新的缓存目录，未修改依赖树或关闭 peer 校验。

```sh
export npm_config_cache="$(mktemp -d)"
pnpm install --frozen-lockfile
pnpm exec playwright install chromium webkit
pnpm check
```

原阶段 2 的 56 项全部通过，含 Registry 18、站点与组件 17、精简宿主 7、Base UI 与 Radix 预设各 4、迁移基准 6。

## 应用基线

两个应用均从同级仓库的干净 `main` 创建独立的本地 `trial/one-stage3` 工作树。两端均为 React / React DOM 19.3.1、Base UI 1.9.0、TS 6.0.3、Vite 8.3.5。Biji 的 React 声明为 `^19.2.7`，实际锁定 19.3.1。下表为锁定版本，两个应用与[阶段 0 摘要](../tests/migration/golden/versions.json)逐字节相符。

| 应用 | 回退提交 | Core / TagTree | 锁文件 SHA-256 前 12 位 | 入口源码 | 原版构建和测试 |
| --- | --- | --- | --- | ---: | --- |
| Douban | [5a68873](https://github.com/jiaowenjun/weimo-douban/tree/5a68873/frontend/web) | 0.4.0 / 0.5.2 | `f5b6f89466ff` | 17 | 在 frontend/web 用 pnpm 12.5.1，生产构建和 18 项测试通过 |
| Biji | [c829820](https://github.com/jiaowenjun/weimo-biji/tree/c829820/frontend/web) | 0.3.0 / 0.5.0 | `b32174fa20f9` | 18 | 在仓库根用 pnpm 11.9.0，生产构建含预算检查、13 项行为测试、类型与契约检查通过 |

用 `node scripts/trials/baseline.ts` 只读检查同级原版。工作树分别运行 `pnpm install --frozen-lockfile`，Douban 执行 `pnpm build && pnpm test`，Biji 执行 `pnpm --filter biji-react build && pnpm --filter biji-react test`。先把两份 frontend/web/dist 保存到仓库外，再在工作树中试装、检查新增依赖与文件、按新锁文件重装，重复原构建与测试。原有大分包提示、Biji 的 Vite 配置与旧包 source map 警告仍在。

## Douban 分面与按钮

在 `frontend/web` 补根 TS、应用 TS 和 Vite 的 `@/*` 映射以及 [components.json](./registry-delivery.md)。从 One 预览地址用官方 CLI 预演后先装树再装按钮，5 + 2 个文件，共享一份主题。保留原模板、对话框、其他 Core 消费者及顶栏 TagBread。试接只改变侧栏、欢迎与登录相关调用。本地首轮接入为 `8d985bf` 和别名修正 `7ac4b20`，最终复验为 `06b9cd7`。

- 分面继续由 `byTag` 映射，`TagNode` 使用真实 children。省略操作回调，显式传 `null` 清空选择。展开集合复制后交回宿主。键盘与触摸均从全部标记展开影视、中国，激活剧情得到 `movie/country/中国/genre/剧情`，URL 的 facet 值为 `country=中国;genre=剧情`。重复选择清空，再切图书。未请求 tag-actions。
- 登录模拟使用合成用户，检查空值禁用、验证、提交、Esc 返回侧栏触发器。保留原对话框布局。下载仍是可聚焦的原生链接，按 UA 分别核对 v0.5.5 的 Mac DMG 与 Windows EXE 地址，不下载文件。间距用应用类显式声明，CTA 与弹窗不再依赖旧按钮类。
- Chromium 和 WebKit 桌面截图中 CTA 高 34px、间距 6px，三级行相对首级左移入 42px，宽 214px、高 40px，圆角 8px。触摸模式目标增至 44px。选中背景取旧版伪元素、新版行，分别验证浅色 #f1f0ee、深色 #262626，无左侧色条。
- 截图发现图标、行尾计数及引导线偏蓝。原版依赖 Core 灰阶，One 使用带蓝相的共享 muted 和 line。新增[两条浏览器用例](../tests/components/tags.test.ts)在旧产物均失败。只在树内改回中性灰，线条沿用原 88% / 28% 灰。操作区与计数选用 #636363 / #a3a3a3，保留比旧占位文字更高的对比度。键盘焦点环独立显示。
- 再装校验过的树，原 18 项应用测试、TS 和生产构建通过。此轮 Chromium 实际请求的 JS 从 208,667 B 增到 212,381 B，CSS 从 10,866 B 增到 14,284 B。JS 和 CSS 各增加一次请求，原因是 Vite 提取共享树样式模块。后续版本的复核见下文。

## Biji 工作区与抽屉

本地试接提交 `cdd3f37`。在 frontend/web 的原别名下安装树，继续使用现有导航状态、编辑框、确认框与工作区逻辑。原测试里直接读取源码的检查同步到新导入及权限接口，保留布局、预算、样式与类型检查。按新锁文件重装后，13 项行为测试、契约检查、类型检查和生产构建均通过。

- 受控展开两层后选中「写作/日记/晨间」。范围导航和未标签均无菜单。登录态 Esc 回到触发器，重命名只发一次 PUT，后代改为「写作/周记/晨间」，另一分支同名标签不受影响。取消删除零写入，确认只发一次 DELETE。原版删除后焦点落到 body，试接版回到父标签「写作」。
- 游客原菜单展示了控制器忽略的删除操作。试接按权限只传重命名，验证「文学」改为「文集」且无远端写入。390 × 844 抽屉把菜单挂在抽屉内、滚动区外，横向无溢出。原先一次 Esc 同时命中 Radix 菜单和外层 Base UI 抽屉。在树与面包屑菜单中仅阻止该 Esc 的传播，保留默认关闭与回焦。双引擎的 4 条嵌套弹层回归用例先失败再通过。
- 原版文字 15px，One 默认 1rem 在此为 16px。增加局部 `--wm-tree-font-size`，宿主传入 `var(--font-size-base)`。维持标题与导航左沿对齐、三级行宽 207px、高 40px、圆角 8px。触摸由 40px 提升到 44px。为菜单可用尺寸加视口回退值，通过原应用的 token 检查。
- WebKit 在禁用 HTTP 缓存的路由拦截下重复请求入口。定位到 Vite 为动态操作菜单同时生成入口依赖的预载。在 Biji 副本仅过滤这一重复预载，两个浏览器实际 JS 请求均为 4 次。

## 同一操作的前后对照

从 One 运行两个独立驱动。每个脚本先传原版的生产目录和记录目录，再换用试接版的目录并追加 `--one`。例如在仓库外保存两份生产构建后执行以下命令。

```sh
node scripts/trials/douban.ts "$DOUBAN_BEFORE" test-results/stage-3/douban-old-report
node scripts/trials/douban.ts "$DOUBAN_AFTER" test-results/stage-3/douban-new-report --one
node scripts/trials/biji.ts "$BIJI_BEFORE" test-results/stage-3/biji-old-report --legacy
node scripts/trials/biji.ts "$BIJI_AFTER" test-results/stage-3/biji-new-report --one --legacy
```

每份生产包分别跑 Chromium 和 WebKit，桌面浅色与模拟触摸深色各一次。共 24 份 JSON 与 68 张截图，本地保留在被忽略的 test-results 下。使用真实页面、路由和请求代码，Playwright 提供固定 API 响应并阻止其他外链，未访问真实账号。等待列表响应再切换分面，排序后逐场景核对 API URL 列表完全一致。无未处理异常。按请求逐文件累计 gzip 9 字节，含实际触发的延迟分包，不含 HTTP 头和接口数据。

| 路径 | JS 请求 · gzip B | CSS 请求 · gzip B | API 请求 | 全部请求 |
| --- | --- | --- | ---: | --- |
| Douban 登录与分面 | 1 → 2 · 208,667 → 212,378 | 1 → 2 · 10,866 → 14,311 | 11 | 15 → 17 |
| Biji 登录工作区 | 3 → 4 · 355,380 → 384,431 | 2 → 2 · 17,099 → 18,155 | 16 | 22 → 23 |
| Biji 游客工作区 | 3 → 4 · 348,336 → 377,425 | 2 → 2 · 17,099 → 18,155 | 0 | 6 → 7 |

两端都只新增一个直接运行依赖 `@radix-ui/react-dropdown-menu`，锁定 2.3.3。仍有旧包调用方，保留应用已有依赖。Biji 有菜单，增加的 JS 包括按需加载的操作模块。应用自身首屏预算口径为登录 110.5 → 110.6 / 115 KiB、游客 357.5 → 360.0 / 455 KiB、个人 364.4 → 366.8 / 455 KiB。该口径不累计后续动态请求。

桌面本地单轮观察，按 Chromium / WebKit 顺序，Douban 就绪为 115 → 115 / 124 → 129 ms，Biji 登录工作区就绪为 886 → 867 / 880 → 900 ms，首次激活至菜单可见为 29 → 16 / 29 → 18 ms。就绪点由脚本等待页面控件确定，包含自动化开销。这些数字仅用于排查明显阻塞，不能推断公网速度或真机性能。

## 升级、定制保护与应用回退

从 One 的 `3cd7d33` 提取原始清单及 Registry 源码，与 `6e35737` 完成宿主修复后的条目对照。无历史的浅克隆用临时兼容样例区分前后版本。实际复验和样例分别通过。消费者执行器移除了强制优先读离线缓存的设置，原机默认缓存也通过，保留 npm 的 peer 检查。

```sh
pnpm build
previous="$(mktemp -d)"
git archive 3cd7d33 registry registry.json | tar -xf - -C "$previous"
# 在新版本中复演阶段 3 的 A 快照时，搭配具有版本路径的历史站点。
git archive 50cb37a site | tar -xf - -C "$previous"
WEIMO_PREVIOUS="$previous" pnpm test:upgrade
```

- 两个独立 HTTP 来源、两个临时 React 宿主。先旧按钮再新树、先旧树再新按钮，均 7 份源码，主题逐字节相同。重复安装后源码、配置和锁文件不变。切换蓝色品牌、保存和筛选正常。
- 在完全匹配旧树的副本中预演后替换为新树，核实实际文件变化并重新构建操作。手改按钮和主题后，`--dry-run` 与 `--diff` 均列出两份文件，差异含本地标记，所有原文件及锁文件摘要保持不变。真实定制由使用者审阅合并。
- 旧按钮宿主先保存 Git 提交，升级来源并加入树和 Radix 后再提交。只在临时宿主中从前一提交恢复 src、components.json、package.json 与 package-lock.json，执行 `npm ci`，全部摘要匹配旧版。再做类型检查、Vite 构建和浏览器换肤及保存操作，全部通过。

## 预览阶段的可访问性补查

对三个组件页分别检查 Chromium 159 和 Firefox 159 的桌面浅色、320px 深色，使用临时安装的 axe-core 4.14.1。键盘操作覆盖按钮保存、三级标签选择、面包屑菜单 Esc 并回焦。640px 视口以 CSS zoom 200% 检查，三页均无水平溢出。

首次扫描在窄屏面包屑页发现三个同名导航地标。两条浏览器联动用例加入唯一名称检查后，在修复前均测得 3 个「标签路径」。通过已有 label 属性区分「标签路径」「图书分类路径」「当前笔记路径」。Chromium 和 WebKit 回归通过。复扫 12 个页面状态，axe 报告的 violations 均为空。自动扫描覆盖有限，正式发布前仍需人工读屏复核。

## 版本化 Registry 与推荐回切

按[快照流程](./registry-delivery.md#6-版本快照与首次发布演练)演练。没有上一正式版本，使用同一套站点与构建工具配两版 Registry 源码。A 来自 Git 归档，临时目录无 .git，来源以本表为准。B 使用当前工作区。构建工具、格式和依赖以 One 的锁文件为准。两次预览都只在独立本地 HTTP 服务上运行。

| 预览 | Registry 来源 | tree.json 的 SHA-256 |
| --- | --- | --- |
| 0.1.0-preview.1 | `3cd7d33` | `00816960c0d35ea92652d8cfb3027bf8f5866405e77a1ea786549a35596fea71` |
| 0.1.0-preview.2 | `6e35737` | `3dddf820aa0b10d9012257fb8cd2ebe3613c3242bd781293b538a4989ca5b3c2` |

- 每版在空目录调用官方 shadcn 4.24.1。按清单核对 3 个公开条目和索引。全部静态文件单独计算摘要。测试拒绝越界版本号、重复构建同一版本，并检测在副本 JSON 末尾多加一个空格的改动。
- 在隔离的可变测试来源读取 retired，删除清单项后重建。同一 Chromium 页面使用默认缓存再次请求，两次均返回 404。有效项仍为 200，单独归档内的旧项也是 200。
- 先从两版候选站点用完整 URL 安装。将原样文件复制至独立部署目录 `/r/<版本>/`，逐份下载对比 SHA-256。新版本安装操作通过前，文档仍推荐 A。部署端使用命名空间实装 B，随后切换文档至 B，再退回 A 并重新实装 A。每次均在新宿主合装、重复安装三项，检查 9 个文件、锁文件、TS 与生产构建，操作保存、选中子标签和面包屑返回。所有详情命令和接入指南与当前推荐一致。两个版本在回切后仍与各自源码相符。
- 两个部署版本的 row、tag-actions、tree-state、theme、retired、slider 和未知名均为 404。CLI 从 B 安装 row、retired、slider 均明确报找不到条目，宿主源码、配置、依赖清单和锁文件未变。未暴露无版本入口、快照清单、package.json 或 Registry 原始目录。
- 此次没有生产发布、公共域名或 CDN 变更。两应用原 main 保持原状。正式上线需另行确认并验证实际站点路由与缓存。

## 最终复验

2027-01-01 在 Apple Silicon 上运行 `pnpm check`，格式、类型、构建、清单和 65 项测试全部通过，无跳过。Registry 18 项、站点及组件 23 项、精简宿主 7 项、Base UI 与 Radix 预设各 4 项、升级 1 项、版本演练 2 项、迁移 6 项。另以旧版真实源码复跑升级、发布和回退。

最后从干净提交 [34da77b](https://github.com/jiaowenjun/weimo-ui-one/commit/34da77baf632d356a48244802a8305c04989f08f) 保留两份预览归档，复验两版 manifest 和部署复装。逐文件核实 Douban 的 7 份和 Biji 的 5 份安装文件都与 preview.2 对应条目内容一致。截图、原始测量、对照页和归档只保留在本机被忽略的 `test-results/stage-3/`。跨平台结果按本次推送提交查看 [GitHub Actions](https://github.com/jiaowenjun/weimo-ui-one/actions/workflows/verify.yml)。
