# 阶段 6 · Biji Web 迁移与回退

下文保留阶段 6 的本地迁移和回退记录。后续上线范围以阶段 7.4 的[Biji 主线与 WDF 站点发布](./stage-7-decision.md#biji-web)为准。

后续 [0.1.0 正式 Registry 升级、双版本对照和恢复](./app-upgrade-0.1.0.md#biji)使用独立工作树。

2027-01-01。Biji 本地分支 `migration/one-stage6` 已完成 12 个成品入口迁移，普通版和独立 WDF 测试版都已[升级到 preview.7](#biji-升级到-preview7)。当前提交为 `46bb978`，撤回升级用 `3e6efc1`，回到迁移前用 `d262f61`。One 和应用可分别构建。未推送 Biji，未部署生产站点，未公开发布 Registry。

[preview.7 整体复验](./stage-6-acceptance.md#preview7-整体复验)和[换机步骤](#回退演练和换机)使用升级后的备份。下文先记录首次迁移至 `preview.5` 的过程。

## 起点与交付边界

- One 的 [`5fe3b4c` 验证](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53125895369) 在 Ubuntu 业务预设中暴露了文档卡片弹出定位时序问题。延迟首帧时，检查读到了 56px，目标为 12px。Chromium、WebKit 都能复现。`d7b25e5` 调整首帧计时后远端仍失败，`78cbd26` 改为跟踪实际几何过渡并重算视口，保留定位断言，增加延迟首帧和慢过渡回归。经授权推送修复，[五项 Actions](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53128834948) 全绿后才开始 Biji。
- Biji 阶段 3 的基准 `c829820` 与独立试接 `cdd3f37` 保留。本机主线已有 4 个未推送的提交，包含 WDF v1、独立测试站和会话隔离。新工作树 `../weimo-biji-one` 从本机已提交的 `d262f61` 建立。原工作树的 `frontend/skyline/project.private.config.json` 有未提交修改，前后校验值一致，未带入迁移。
- Node 26.11.1、应用 pnpm 11.9.0。先冻结安装、构建两个站点并留下原始浏览器记录。旧版 Web 有 15 项行为测试，另有契约脚本、类型检查和共享工作区的 6 项测试。原 ESLint 报告两个 TagBar Hook 依赖警告。旧 Template 0.4.5 要求 Core ~0.2.0，锁定值为 0.3.0。
- One `d0ad7e8` 调整 React 引用读取、清理与状态派生，适配宿主的 React Hooks 和刷新规则。用这个提交制作并校验 `0.1.0-preview.5` 本地快照。该修订、验收脚本 `e1eaac4` 和交接记录 `3b9173f` 已推送至 One 的 `main`。[本轮五项 Actions](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53134994519) 全部通过。
- 官方 shadcn 4.24.1 在真实 Web 工程安装到 `src/components/weimo`。配置为 `base-nova`、`rsc: false`、`tsx: true` 和 `@/components`。逐项先预演再安装，再次安装时对比源码、配置和锁文件。最终在独立副本组合安装全部 12 项，47 个文件与快照内容逐字节一致，重复安装后 Git 工作树干净。宿主只导入成品，保留 One 的品牌配置和系统配色。

## 应用提交与独立验收

每一项都经过冻结安装、Web 测试及契约、类型检查、ESLint、Vite 生产构建与原体积预算检查，使用 Chromium 和 WebKit 复验个人及游客页面。表中均为 Biji 本地提交。

| 入口 | 提交 | 行为与边界 |
| --- | --- | --- |
| tree | `15762c5` | 受控展开、同名末段、菜单权限、重命名子路径、取消删除及确认、焦点恢复。菜单挂载点位于侧栏内部 |
| breadcrumb | `ae3ed20` | 从晨间回到日记再重新选中，个人和游客使用同一标签导航 |
| stats | `f9d0dc4` | 笔记、字数、天数、侧栏边距和 Biji 格式 |
| heatmap | `b24d717` | 13 周共 91 格、当天筛选与清除，移除旧 Stats |
| button | `bba1343` | 登录空表单、加载失败后的重试、筛选与标签。按路由加载工作区样式，保留登录预算 |
| menu | `b874bdf` | 方向键或触摸进入二级排序，确认升序搜索请求，笔记操作菜单进入编辑和取消 |
| toolbar | `f4a541f` | 标签键盘移动、换行和空标签宽度。单行标签利用留白扩展热区，触控卡片恢复到原高度 |
| dialog | `a61d5f3` | 引用详情、批注、标签清空和确认。输入法组合期间不提交，移除旧 TagTree 包和内部控件 |
| card | `7c377da` | 登录与引用外框，避免双层材质。登录或会话恢复时加载原响应校验逻辑 |
| document-card | `107e08f` | 整体传递 WDF、标签和引用，同一请求负责写入与回显。失败保留草稿，窄屏内层选择器先处理 Escape |
| composer | `31b9c72` | 新建取消、写入、动画落定、失败重试、游客本地提交。共享创建逻辑向调用方返回失败信息，旧 Editor 退出 |
| site-shell | `9a242c0` | 桌面双栏、390px 抽屉、滚动和主题同步，旧 Template 退出 |

`2eb836a` 将分页观察放回宿主，保留末尾 240px 预加载、加载中及失败后暂停、手动重试、断开观察。移除 Core、Base UI、旧样式入口、构建去重项和过期例外。新增分页和空白文档测试。`920e6f1` 同步共享契约脚本对 Vite 原生路径写法的检查。`7341d22` 恢复登录表单在区块中的原始行高。`3e6efc1` 补齐应用 README。

## 实测差异

One 本地格式、严格类型、构建与 Registry 产物校验均通过。Registry 30 项、站点和组件 64 项、消费者安装 30 项、迁移对照 6 项、升级 1 项、版本化交付与回退 2 项，共 133 项通过，零跳过。本次单应用验收未跑全套预设，随后在[阶段 6 整体验收](./stage-6-acceptance.md)中补齐。

普通版使用 `/biji/`、`/biji/api/` 与 `biji-react.auth`。独立 WDF 测试版使用 `/biji-wdf/`、`/biji-wdf/api/` 与 `biji-wdf-react.auth`。分别构建、打开对应生产页面，检查会话键、请求头、WDF v1 载荷和路径。Chromium 159、WebKit 27.2 各运行桌面浅色和模拟触摸深色。Playwright 只在本机为业务接口提供合成响应，阻止其他外部请求。未使用真实账号或生产数据，未验证实际后端、真机和线上缓存。

使用普通版同场景报告逐项比较接口 URL 和次数，忽略并发次序，保留重复请求。4 个场景 × 4 种组合全部一致。登录场景含一次成功进入工作区，笔记场景包含首屏及翻页失败后的手动重试、排序、编辑、批注和新建。按实际请求逐文件累计 gzip 9，包含打开菜单才请求的分包。

| 场景 | 业务请求次数，前后相同 | JS 请求 | JS 字节 | CSS 请求 | CSS 字节 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 登录并进入个人页 | 5 | 3 → 6 | 355561 → 324940 | 2 → 2 | 17099 → 17901 |
| 个人标签导航 | 16 | 3 → 6 | 355561 → 324940 | 2 → 2 | 17099 → 17901 |
| 个人笔记工作区 | 22 | 3 → 6 | 355561 → 324940 | 2 → 2 | 17099 → 17901 |
| 游客标签导航 | 0 | 3 → 4 | 348561 → 311040 | 2 → 2 | 17099 → 17901 |

新增请求来自认证契约、校验库和标签菜单分包。个人页 JS 与 CSS 合计减少 29819 字节，游客减少 36719 字节。静态依赖闭包按宿主原有脚本另算，单位为 KiB gzip。

| 原预算检查 | 迁移前 | 迁移后普通版 | 迁移后 WDF 版 | 上限 |
| --- | ---: | ---: | ---: | ---: |
| 登录首屏 | 110.7 | 100.5 | 100.5 | 115 |
| 游客 | 357.7 | 321.0 | 321.0 | 455 |
| 个人 | 364.5 | 334.4 | 334.5 | 455 |

- 最终 Web 17 项行为测试、共享工作区 6 项测试、全部相关契约和类型检查通过。ESLint 无警告，`pnpm peers check` 无问题。Vite 仍提示存在超过 500 kB 的压缩前分包，原预算阈值未改动。
- 1050 × 850 视口中，登录按钮保持 314 × 34，样例笔记卡保持 674 × 157.375，详情截图保持 680 × 412。选中标签行宽 207、字号 15、圆角 8，浅色 `#f1f0ee`、深色 `#262626`，无左侧色条。保留可见键盘焦点轮廓。桌面行高仍为 40，触控行高从 40 增至 44，展开后可滚动内容更长。动画完成后按可见行坐标直接触摸，两个引擎的滚动位置均保持 0。图标、焦点、阴影及文字栅格化仍有像素差异。
- 附加操作单独验收。取消删除没有 DELETE，确认仅发一次，删除后焦点回到父标签。游客菜单移除旧版多余的删除入口，支持抽屉内重命名后重开核对，创建笔记不访问接口。个人更新和新建分别模拟首次 503，确认草稿仍在，重试请求体与首次一致。批注保持来源引用。窄屏编辑器中关闭标签选择器仍保留编辑状态。

## Biji 升级到 preview.7

One 的按钮修复 `a835ab5` 和 Douban 记录 `86e99be` 推到 GitHub `main` 后，[Actions 53139852489](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53139852489) 的 5 项任务一次通过。Ubuntu 主任务 129 项、三组预设 46 项、macOS 迁移 6 项，共 181 项，零跳过。此结果仅覆盖 One `86e99be`。在独立克隆中冻结安装并复验格式、严格类型、构建、Registry 产物及 102 项测试。`86e99be` 构建的 23 个条目和索引与 `a835ab5` 的 `0.1.0-preview.7` 逐字节一致。

### 安装和文件边界

- 远端验证通过后，从 `3e6efc1` 新建独立工作树。先核对 `preview.5` 的 47 个文件，再用官方 shadcn 4.24.1 对 12 个入口组合执行 `add --dry-run`。46 个文件相同，只有 `button.tsx` 需要覆盖。用 `--diff` 核实内容，确认工作树干净后在该副本执行 `--overwrite`。重复普通安装无新增差异。另在一次性副本定制按钮与共享 `_internal/theme.css`，两处改动均能预览，预览前后内容相同。
- Biji `46bb978` 仅修改 `frontend/web/src/components/weimo/button.tsx` 和 Web README。button、document-card、composer 与 site-shell 共享按钮。47 个交付文件均与快照一致，宿主调用、配置、CSS、依赖清单和根锁文件未改。无旧 UI 包或 Base UI 引用。
- 从根目录用 pnpm 11.9.0 冻结安装，Web 17 项、共享工作区 6 项、契约、类型检查、peer 检查、ESLint 零警告、普通版和 WDF 版生产构建均通过。原预算上限仍为 115 / 455 / 455 KiB gzip。两版的登录、游客、个人分别为 100.5 / 321.0 / 334.5 KiB。普通版个人页此前为 334.4 KiB。保留 Vite 对超过 500 kB 分包的提示。

### 浏览器与资源

在 Chromium 159、WebKit 27.2 分别运行桌面浅色和模拟触摸深色。生产构建分别从 `/biji/` 和 `/biji-wdf/` 打开，核对 API 前缀、会话隔离、WDF 请求头与载荷。业务接口使用本机固定数据。未覆盖真实账号、线上服务和缓存、真机或读屏。

1. 与迁移前 `d262f61` 比较，普通版和 WDF 版各 16 组同路径对照通过。再以 `3e6efc1` 对照 `46bb978`，每版比较 16 组常规报告和 16 组扩展报告，合计 64 组。每组业务 URL、次数、资源请求数一致，保留重复请求。复验受控展开、标签路径、菜单权限、重命名、取消和确认删除、回焦、分页重试、草稿保留与重试载荷、批注、游客本地新建和窄屏编辑器。
2. 390 × 844 游客页用点击或触摸打开侧栏，再按 Escape。交叉检查两版、两个引擎、两种输入、正常或减少动态效果、立即或 450ms 后关闭。旧版 22/32 次回到按钮，10 次失败均在 WebKit。升级后 32/32 次回焦。按钮引用在无过渡关闭时的失效原因见[修复说明](./stage-6.md#来源与焦点回归)。[回归脚本](../scripts/trials/biji-drawer.ts)在检查前移开触发器焦点，分别立即关闭和等待实际过渡结束再关闭。两份旧构建都能复现失焦，两份新构建共 32 次通过。
3. 升级前后 160 对截图中，普通版 71/80、WDF 版 74/80 逐像素一致。另 12 对各至多 50 个像素相差 1 至 2 级。普通版 WebKit 的 3 对触摸截图有 2px 滚动差，标签行和统计区一起偏移。等待展开结束后直接触摸可见行，两版滚动位置保持 0，选中行截图一致。仍为 8px 圆角中性底色，无左侧色条，桌面与触控高度分别为 40 和 44px。登录按钮颜色过渡同为 160ms，稳定后 8 对截图一致。

按页面实际加载资源统计，JS 和 CSS 均按 gzip 9 计算。个人页 JS 6 次请求，游客 4 次。CSS 均为 2 次、17,901 字节。

| 实际加载 JS 字节 | 普通版 | WDF 版 |
| --- | ---: | ---: |
| 个人页 | 324,940 → 324,959 | 324,953 → 324,962 |
| 游客页 | 311,040 → 311,060 | 311,058 → 311,067 |

另在新桌面上下文交替运行两版各 8 次。游客「文学」菜单可操作的中位耗时，普通版 Chromium 842 → 843ms、WebKit 881 → 868ms，WDF 版分别为 844 → 844ms、842 → 846ms。按 Enter 至重命名项可见，四组依次为 18 → 17ms、23 → 25ms、18 → 18ms、24 → 23ms。数据仅作本机样本。

## 回退演练和换机

### 当前备份

从只有 `c829820` 前置历史的新仓库导入 `test-results/stage-6/biji-preview7.bundle`，核对对象和祖先关系。备份含 4 个本地主线提交和 17 个迁移提交，SHA-256 为 `70b6d459a9ac5600325cc50fcd41a5ce961ccdaf980c79227d22b81b052fdc59`。不含原工作树的未提交配置。

从 `46bb978` 依次切换到 `3e6efc1`、`d262f61` 和 `46bb978`。三次都按各自锁文件冻结安装、执行共享和 Web 测试、类型检查、lint 与两种构建。六份生产目录分别与对应留样逐字节一致。`d262f61` 保留原有两条 lint 警告。验证后仅快进本地迁移分支，再次冻结安装复验，两份产物均与独立副本一致。回退应使用完整应用提交，保留主线已有的 4 个提交。

### 首次迁移的历史备份

在另一个干净的 Biji 工作树依次切换 `7341d22 → d262f61 → 7341d22`，每次都用对应根锁文件冻结安装、运行共享测试、Web 测试、ESLint 和两个生产构建。三个检查点的 `dist` 与 `output/biji-wdf` 分别执行 `diff -qr`，均与对应留样逐字节一致。回退保留旧版完整依赖与共享工作区代码，单独替换组件目录无法恢复旧版。没有操作部署、数据库或用户主线。

本机 One 目录内的 `test-results/stage-6/biji.bundle` 是忽略跟踪的增量备份，SHA-256 为 `3da6e8978e11d83ed96fdfd3417b068530d8f4f2254c6017b85a355caf1f31cf`。它以 `c829820` 为前置，包含原应用本机领先的 4 个提交和迁移的 16 个提交。原工作树中的未提交文件不在其中。已在只有前置提交历史的新仓库中验证导入，检查祖先关系和 Git 对象，再次冻结安装、运行共享测试、Web 测试和 ESLint。两个生产目录与迁移工作树逐字节一致。

### 新机导入和复验

换机时单独保管新版 `biji-preview7.bundle`。重建快照所需的 One 提交已可从 GitHub 获取，见[交接指南](./progress.md#阶段-6-交接)。使用已有 `c829820`、尚无迁移分支的 Biji 克隆，从 One 根目录执行以下命令。若目标分支已存在，先核对其提交，不要覆盖。

```sh
bundle="$PWD/test-results/stage-6/biji-preview7.bundle"
shasum -a 256 "$bundle"
git -C ../weimo-biji bundle verify "$bundle"
git -C ../weimo-biji fetch "$bundle" refs/heads/migration/one-stage6:refs/heads/migration/one-stage6
git -C ../weimo-biji worktree add ../weimo-biji-one migration/one-stage6
git -C ../weimo-biji-one rev-parse HEAD
```

预期为 `46bb97801525138eb77a29746d799b21c2e9c066`。应用可直接在此工作树运行，不需要启动 One。以下脚本从 One 根目录另建两个工作树以重复验收，先按[换机说明](./progress.md#阶段-6-交接)检出包含回归脚本的 One `554977a`，安装 One 依赖及 Playwright 浏览器。

```sh
review="$(mktemp -d)"
git -C ../weimo-biji worktree add --detach "$review/old" d262f61
git -C ../weimo-biji worktree add --detach "$review/one" 46bb978
(
  set -e
  for version in old one; do
    (
      cd "$review/$version"
      pnpm install --frozen-lockfile
      pnpm --filter @weimo/workspace-core test
      pnpm --filter @weimo/workspace-core typecheck
      if [ "$version" = one ]; then pnpm peers check; fi
      cd frontend/web
      pnpm test
      pnpm lint
      if [ "$version" = one ]; then pnpm exec eslint --max-warnings 0 .; fi
      pnpm build
      pnpm build:wdf
    )
  done
  for site in main wdf; do
    set --
    suffix=dist
    if [ "$site" = wdf ]; then
      suffix=output/biji-wdf
      set -- --wdf
    fi
    old="$review/old/frontend/web/$suffix"
    new="$review/one/frontend/web/$suffix"
    out="$review/$site"
    node scripts/trials/biji.ts "$old" "$out/nav-old" "$@"
    node scripts/trials/biji.ts "$new" "$out/nav-one" --one "$@"
    node scripts/trials/biji-workspace.ts "$old" "$out/edit-old" "$@"
    node scripts/trials/biji-workspace.ts "$new" "$out/edit-one" --one --compare "$@"
    node scripts/trials/biji-compare.ts "$out/nav-old" "$out/nav-one" "$out/edit-old" "$out/edit-one"
    node scripts/trials/biji.ts "$new" "$out/nav-full" --one --full "$@"
    node scripts/trials/biji-workspace.ts "$new" "$out/edit-full" --one "$@"
    node scripts/trials/biji-drawer.ts "$new" "$out/drawer" "$@"
  done
)
```

[导航](../scripts/trials/biji.ts)、[工作区](../scripts/trials/biji-workspace.ts)和[对照](../scripts/trials/biji-compare.ts)保留截图、版本、布局和请求记录。原始记录在本机 `test-results/stage-6/biji/`，升级报告、截图、快照和日志在 `test-results/stage-6/biji-preview7/`，未纳入 Git。`--legacy` 仅用于[阶段 3](./stage-3.md)的旧 API 路径，两份历史生产包也已重放。核对完成后，用 `git -C ../weimo-biji worktree remove "$review/old"` 和同样的 `"$review/one"` 命令移除临时工作树。

## 重建安装来源

在独立且干净的 One `a835ab5` 工作树中，用项目指定的 pnpm 执行以下命令，保留完整 manifest 与对应 dist。复现首次迁移时改用 `d0ad7e8` 和 `0.1.0-preview.5`。

```sh
pnpm install --frozen-lockfile
archive="$(mktemp -d)"
pnpm snapshot 0.1.0-preview.7 "$archive"
pnpm snapshot 0.1.0-preview.7 "$archive" --check
python3 -m http.server 43865 -b 127.0.0.1 -d "$archive/0.1.0-preview.7/dist"
```

在另一个终端进入隔离的 Biji `frontend/web` 目录。只对应用中的成品入口执行安装，所有依赖由条目声明。以下命令以单个按钮为例。

```sh
item=http://127.0.0.1:43865/r/0.1.0-preview.7/button.json
pnpm dlx shadcn@4.24.1 add "$item" --dry-run
pnpm dlx shadcn@4.24.1 add "$item" --diff src/components/weimo/button.tsx
```

首次迁移时还在临时副本中用官方 CLI 将 12 项还原至 `78cbd26` 的 `0.1.0-preview.4`，核对 47 个文件，再给按钮加入本地标记。对 `preview.5` 运行 `--diff` 能定位该标记，组合 `--dry-run` 前后源码、配置、锁文件摘要不变。撤销试验标记并确认恢复原始摘要后，仅在此一次性副本中使用 `--overwrite` 升级。47 个文件逐一匹配 `preview.5`，工程摘要与最终代码一致。此演练验证了检查步骤，不能据此假定强制覆盖会合并手工修改。

检查所有共享文件和定制差异，确认合并策略后再执行 `add`。本机临时服务只绑定回环地址，验收结束后关闭。
