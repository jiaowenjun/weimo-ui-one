# 阶段 6 · Douban Web 退出旧 UI 依赖

下文保留阶段 6 的本地迁移和回退记录。后续上线范围以阶段 7.4 的[Douban Web 发布与恢复](./stage-7-decision.md#douban-web)为准。

[0.1.0 本地升级](./app-upgrade-0.1.0.md#douban) · [preview.7 升级与回退](#douban-升级到-preview7) · [preview.7 整体复验](./stage-6-acceptance.md#preview7-整体复验) · [Biji Web 的双路径验收和回退](./stage-6-biji.md)

2027-01-01。One 的 [GitHub Actions](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53121814595) 在 `5c6bac5` 五项全过后，从 Douban 的 `5a68873` 新建同级工作树 `../weimo-douban-one`。迁移限于 `frontend/web`。本地分支 `migration/one-stage6` 首次迁移的代码为 `22b7a55`，交接说明为 `aca3274`。当前为 `8570ab9`。原应用主线、阶段 3 的 `trial/one-stage3` 和生产环境保留。

## 逐项验收与提交

按 One `5c6bac5` 创建本地快照 `0.1.0-preview.3`，核对 manifest 后仅在回环地址提供 HTTP 服务。官方 shadcn 4.24.1 将下列入口安装到 `src/components/weimo`，应用使用 TypeScript 和 Vite 的 `@` 别名。站点保留自己的路由、数据层和样式变量。直接入口与共享文件按 Registry 清单去重，未向使用者暴露内部组件。

每项变更分别用 pnpm 12.5.1 冻结安装、运行 `tsc -b` 和 Vite 生产构建、18 项应用测试、`pnpm lint` 与相应浏览器场景。下表均为 Douban 的本地提交。

| 提交 | 迁移项 | 核对内容 |
| --- | --- | --- |
| `207363f` | tree | 受控展开、真实多段路径、重复选择清空、评分与零计数隐藏、纯导航无菜单 |
| `adb659c` | button | 键盘和触摸激活、客户端下载锚点和平台地址、图标间距 6px |
| `21e1ed2` | breadcrumb | 用实际筛选步骤生成路径，返回国家和类别根，移除旧 TagTree |
| `106b2cb` | switch | 两项偏好联动、空格切换、详情缓存 PATCH 503 后恢复 |
| `74473b5` | dialog | ID 验证、登录与设置、Esc 回焦、导出失败后重试并读取 CSV 的 BOM、引号和最后一条 |
| `0bf0110` | stats | 三类计数、数字滚动、未登录零态 |
| `5e49f4a` | heatmap | 13 周共 91 格、当日计数与侧栏尺寸，移除旧 Stats |
| `9370b6e` | notice | 进度先到 100% 仍等待服务端完成，完成后显示 2.4 秒，窄屏顶栏让位，淡出后清理 |
| `9ae47cc` | document-view | 评语换行、HTML 字面量与 WDF 只读渲染，移除旧 Editor，未引入 Tiptap 或 ProseMirror |
| `598e74b` | card | 保留原生壳依赖的列表项与数据属性，实测折叠标题平移动画前后均为 280ms、ease-in-out |
| `0b5d155` | mini-site | 欢迎页、系统配色切换、截图和图标、320px 无横向溢出 |
| `b53fd84` | site-shell | 699 / 700px 布局切换、抽屉中打开设置与账号、逐层关闭和回焦，移除旧 Template |
| `22b7a55` | 分页及清理 | 列表内观察 240px 预加载范围。第二页失败后停止自动触发，点击重试。没有观察器时保留加载按钮。移除最后的 Core、Base UI 和旧包安装例外 |
| `aca3274` | Web 说明 | 记录快照、宿主契约与旧版恢复命令，无生产代码变化 |

### 对照发现与处理

- 原弹层依赖旧组件内部类和间距。切换后改用宿主的标题及操作区样式，修正底部间距。桌面登录截图 560 × 188px，390px 宽时弹层宽 366px、垂直居中。设置开关轨道、登录边缘及侧栏图标和灰阶仍有局部像素差异。
- 原生抽屉位于浏览器顶层，挂在 body 的内层弹窗能显示但收不到指针。由宿主的 `use-dialog-container.ts` 跟踪打开的抽屉，将内层弹窗挂到其中，回到宽屏时恢复正常挂载。验证真实点击、模拟触摸、两次 Esc 分别回到内外触发器，另测开着弹窗跨断点返回、清除 ID 和返回主页。
- 两个引擎的桌面欢迎页整页截图均与原版逐像素一致。桌面按钮高 34px，选中行 214 × 40px、8px 圆角、中性底色、无左边框和阴影。触摸模式沿用 One 的 44px 点击区，按钮和树行原高分别为 34 与 40px。首张卡片、统计和热力图的边界与原版相同。折叠动画通过浏览器实际动画参数与临时节点移除检查，截图只用于静态对照。
- 直接运行依赖从 12 项减至 8 项。旧 UI 导入、旧全局样式覆盖、五个旧包和 Base UI 已从 Web 的源码引用和锁文件中退出。Lucide 锁定版本由 1.63.0 变为 1.98.0，新增 Radix Dialog 和 Dropdown Menu，详见[迁移基准](./migration-baseline.md#阶段-6-douban-web)。
- 最终 `pnpm lint` 退出码为 0，仍有 11 条警告，来自交付源码中的 React Hook 依赖、ref 读取、effect 更新、可变引用和组件导出。未关闭规则或在宿主修改分发文件。后续 One `d0ad7e8` 已调整源头实现。[隔离升级复验](./stage-6-acceptance.md#用当前-one-复装)中警告清零，此处记录的是 `aca3274`。后续[升级到 preview.7](#douban-升级到-preview7)已消除警告。

## 生产构建与网络

Chromium 159 和 WebKit 27.2 分别运行桌面浅色和模拟触摸深色。通过 Vite preview 打开 `/douban/` 的实际生产构建，浏览器拦截业务 API 并使用合成数据，阻止其他外部访问。逐场景比较 URL 和重复次数，以下结果在四种组合中一致。额外的评分、面包屑、窄屏抽屉等操作单独运行。完整复验生成 52 份 JSON 和 156 张截图，保存在本地的 `test-results/stage-6/douban/`。

| 相同操作 | 业务 API 次数（前后相同） | 总请求数（旧 → 新） |
| --- | ---: | ---: |
| 登录、分面与分类跳转 | 11 | 15 → 17 |
| 设置、导出和自动翻页 | 13 | 16 → 18 |
| 第二页 500 后重试 | 14 | 17 → 19 |
| 无 IntersectionObserver 的手动翻页 | 13 | 16 → 18 |
| 同步轮询与退场 | 12 | 15 → 17 |

按实际请求文件逐个以 gzip 级别 9 计算。JS 从 208,667 降至 181,759 字节，CSS 从 10,866 增至 12,003 字节，合计 219,533 → 193,762 字节，减少 25,771 字节（11.7%）。树拆出独立的脚本和样式，JS 和 CSS 请求各从 1 次变为 2 次。未请求标签操作模块。体积不含图片、API 响应及未加载的动态文件。

本次未连接真实账号和线上服务，未下载客户端或启动原生桌面壳。平台通过浏览器用户代理模拟。线上缓存、真实设备、系统读屏及生产部署仍需另行验证。

## 安装与升级保护

One 本地运行了格式检查、严格类型检查、构建、Registry 产物检查、30 项 Registry 测试、62 项站点及组件测试和 6 项迁移基准测试。共 98 项通过，无跳过。使用干净的 `5c6bac5` 及其锁文件可以重建同一来源的快照。归档目录需新建。

```sh
archive="$(mktemp -d)"
pnpm snapshot 0.1.0-preview.3 "$archive"
pnpm snapshot 0.1.0-preview.3 "$archive" --check
python3 -m http.server 43863 -b 127.0.0.1 -d "$archive/0.1.0-preview.3/dist"
```

在 Douban 的独立 Web 副本中，用官方 CLI 对每个入口先预演、再安装、再重复安装。例如在另一个终端执行以下命令。

```sh
item=http://127.0.0.1:43863/r/0.1.0-preview.3/tree.json
pnpm dlx shadcn@4.24.1 add "$item" --dry-run
pnpm dlx shadcn@4.24.1 add "$item"
```

- 预演和重复安装均未改变源码、配置或锁文件。将 12 个 URL 一次交给 CLI 复装，跳过全部 38 个文件。逐文件比对 Registry 的 content 与应用源码，字节一致。
- 临时修改按钮文件，再对按钮 URL 执行 `add` 的 `--diff src/components/weimo/button.tsx`，预览能定位该改动，文件保持原样。后续升级先检查共享文件差异，保留用户定制。本轮未发布新版本，跨版本分发验证见[阶段 5](./stage-5.md#阶段-5-整体验收)。

## 复验与回退

**恢复验证**　在额外的干净工作树中按 `22b7a55 → 5a68873 → 22b7a55` 切换。每次冻结安装、构建、18 项测试与 lint 均通过。旧版与原始对照目录、新版与首次迁移目录分别执行 `diff -qr`，两次都没有差异。再用只克隆原 main 的新仓库导入下述备份，构建结果仍与迁移版逐字节一致。完整浏览器验收直接使用回退的旧版和从备份重建的新版。

**恢复首次交接版**　以下命令针对 `aca3274`，新版使用[升级后的备份](#回退与备份)。应用提交不随 One 下载。当前机器的增量备份位于 One 根目录下的 `test-results/stage-6/douban.bundle`，不纳入版本控制。换机前单独保存此文件及本地 One 验收提交。在新机器的 One 根目录放回备份，确认同级 Douban 已有基准 `5a68873` 且目标分支尚不存在，再执行以下命令。

```sh
bundle="$PWD/test-results/stage-6/douban.bundle"
git -C ../weimo-douban bundle verify "$bundle"
git -C ../weimo-douban fetch "$bundle" refs/heads/migration/one-stage6:refs/heads/migration/one-stage6
git -C ../weimo-douban worktree add ../weimo-douban-one migration/one-stage6
```

**并排复验**　从 One 根目录运行，先按[换机指南](./progress.md)装好依赖和浏览器。两个版本使用不同工作树和锁文件。只需旧版时，取下面的 `old` 工作树即可，无需更改当前分支或覆盖配置。恢复新版时使用 `one` 工作树。需要定位单步差异时，将 `aca3274` 换成表中对应的提交。

```sh
review="$(mktemp -d)"
(
  set -e
  git -C ../weimo-douban worktree add --detach "$review/old" 5a68873
  git -C ../weimo-douban worktree add --detach "$review/one" aca3274
  for version in old one; do
    (cd "$review/$version/frontend/web" && pnpm install --frozen-lockfile && pnpm build && pnpm test && pnpm lint)
  done
  node scripts/trials/douban-compare.ts "$review/old/frontend/web/dist" "$review/one/frontend/web/dist" "$review/results"
)
```

[对照脚本](../scripts/trials/douban-compare.ts) 为每个场景创建独立目录，写入截图和 JSON。重复运行换用新的记录目录。记录检查完毕后，可通过 `git -C ../weimo-douban worktree remove "$review/old"` 和 `git -C ../weimo-douban worktree remove "$review/one"` 清理这两份临时检出。保留正式迁移工作树和备份。

## Douban 升级到 preview.7

2027-01-01，Douban 本地 `migration/one-stage6` 从 `aca3274` 升级至 `8570ab9`。撤回这次升级使用 `aca3274`，返回旧 UI 使用 `5a68873`。本次 Douban 升级未改动两款应用主线。[Biji 随后也升级至同一快照](./stage-6-biji.md#biji-升级到-preview7)。

### 来源与焦点回归

One 推送 `09014ea` 后，[GitHub Actions](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53136795526) 五项任务、179 项测试全部通过。该提交只改文档，重新构建的 23 个公开条目和索引与归档的 `0.1.0-preview.6` 一致。随后本机升级验证发现一处回焦回归。修复 `a835ab5` 与验收记录 `86e99be` 推送后，[新一轮 Actions](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53139852489) 五项任务、181 项测试全部通过。应用验收在本机执行。

在 699 × 390 的 WebKit 窗口用指针打开侧栏，按 Escape 关闭。开启减少动态效果时，`preview.3` 四次均回到打开按钮，`preview.6` 四次均失焦。普通动画下快速关闭也能复现。按钮的命令式引用曾在每次重新渲染时清空，而无退场过渡的抽屉会在同次布局阶段恢复焦点，此时还取不到触发器。

[按钮](../registry/weimo/button.tsx)在 One `a835ab5` 改为直接转发原生引用，磨砂模式用稳定的回调绑定节点与清理函数。[回归测试](../tests/components/sites.test.ts)覆盖触发器未获焦且没有退场动画的情况，Chromium、WebKit 在修复前均失败，修复后均通过。真实 Douban 页面复验两个引擎、两种动态效果偏好，共 16 次快速或等待后关闭，均恢复焦点。

One 另用本地工作副本复验格式、类型、构建和产物校验。Registry 30 项、组件和站点 66 项、迁移 6 项、消费者 30 项、升级 1 项、版本化交付与回退 2 项，加上 7 个受影响入口各两种预设，共 149 项通过。预设复验覆盖 button、site-shell、mini-site、image-viewer、image-uploader、document-card、composer。其余预设由随后运行的 Actions 覆盖。

### 安装与验收

- 从干净的 `a835ab5` 生成并校验 `0.1.0-preview.7`。重新检出 `aca3274`，确认 38 个交付文件与 `preview.3` 完全一致后，按[迁移清单](#逐项验收与提交)的 12 个成品用官方 shadcn 4.24.1 组合安装。对照 `--dry-run` 和 `--diff`，仅对已核实无本地改动的隔离副本执行 `--overwrite`。重复普通安装未增加差异。另在临时副本给按钮与共享站点文件加入定制，两处均可预览差异，预览后内容保持不变。
- 交付文件与 `preview.7` 逐字节匹配。只更新 button、dialog、heatmap、tree、sidebar、mini-site、site-shell 和共享的 `_internal/site.tsx`。宿主逻辑、样式、配置、依赖与锁文件未变。Oxlint 1.90.0 仍检查 56 个文件、116 条规则，警告 11 → 0。`pnpm exec oxlint --deny-warnings`、peer 检查、18 项应用测试、类型检查及 Vite 生产构建均通过。
- 使用上文的生产构建对照脚本，分别对 `aca3274` 和 `8570ab9` 执行完整流程，共两套各 52 份报告、156 张截图。直接比较两版中相同的 32 份 One 页面报告，20 组常规操作与 12 组额外操作的业务请求、关键布局、动画参数一致。复查下载链接、受控分面、评分、嵌套弹窗回焦、CSV、分页失败重试与同步通知。触控行高 44px，中性底色且无左侧色条。另测热力图悬停、键盘提示与触摸，跨断点时保留分面展开状态，内层滚动区仍按原行为回到顶部。
- 两版直接对照的 104 张截图中有 99 张一致，差异在 Chromium 的分面与登录框。等待字体就绪、有限动画结束并再等 1 秒，重新截取欢迎按钮、登录框及分面，12 张中 11 张一致，剩余一张仅登录框边缘 5 个像素相差 1 级 RGB。
- 实际加载的 JS gzip 从 181,759 增至 182,180 字节，CSS 均为 12,003 字节。合计 194,183 字节，比升级前多 421 字节，比迁移前少 25,350 字节。JS 和 CSS 仍各两次请求。桌面新建浏览器上下文，两版交替各跑 8 次。欢迎页下载链接可聚焦的中位时间在 Chromium 为 98 → 107ms，WebKit 为 120 → 122ms。点击体验网页版到登录输入框可见分别为 99 → 101ms 和 68 → 70ms。仅为并行测试期间的本机样本，业务 API 为固定响应。

如需重建安装源，先按[换机指南](./progress.md#阶段-6-交接)核对 One 的远端历史。在 One 根目录执行以下命令，不在旧归档上覆盖写入。

```sh
work="$(mktemp -d)"
git worktree add --detach "$work/one" a835ab5
(
  cd "$work/one" &&
  pnpm install --frozen-lockfile &&
  pnpm snapshot 0.1.0-preview.7 "$work/archive" &&
  pnpm snapshot 0.1.0-preview.7 "$work/archive" --check
)
```

### 回退与备份

在只有 `5a68873` 前置历史的新仓库导入新版增量备份，按 `8570ab9 → aca3274 → 5a68873 → 8570ab9` 切换。每次按对应锁文件冻结安装，执行测试、lint 和构建。四次 `dist` 分别与对应版本的留样逐字节一致。回退恢复完整应用和锁文件，旧版本仍有其原始 lint 结果。

旧的 `douban.bundle` 保留。要恢复本次升级，按上文恢复步骤将文件名换成 `douban-preview7.bundle`，并排复验时将 `aca3274` 换成 `8570ab9`。新版备份 SHA-256 为 `0d8f751ac99c447b9dababd7a2b5d6f7a2a802b8aa63fe6f12b2cfda75c84a7b`。One 的修复可从 GitHub 获取，见[换机指南](./progress.md#阶段-6-交接)。快照、终端日志、截图与请求报告保存在本机 `test-results/stage-6/douban-preview7/`，不纳入版本控制。
