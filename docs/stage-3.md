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
