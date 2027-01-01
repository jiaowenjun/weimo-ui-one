# 阶段 6 · Biji Web 迁移与回退

2027-01-01。Biji 的本地分支 `migration/one-stage6` 已完成 12 个成品入口的迁移。最终应用代码为 `7341d22`，含交接说明的分支头为 `3e6efc1`。旧版回退点为 `d262f61`。One 和应用的代码可以分别构建。未推送 Biji，未部署生产站点，未公开发布 Registry。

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

## 回退演练和换机

在另一个干净的 Biji 工作树依次切换 `7341d22 → d262f61 → 7341d22`，每次都用对应根锁文件冻结安装、运行共享测试、Web 测试、ESLint 和两个生产构建。三个检查点的 `dist` 与 `output/biji-wdf` 分别执行 `diff -qr`，均与对应留样逐字节一致。回退保留旧版完整依赖与共享工作区代码，单独替换组件目录无法恢复旧版。没有操作部署、数据库或用户主线。

本机 One 目录内的 `test-results/stage-6/biji.bundle` 是忽略跟踪的增量备份，SHA-256 为 `3da6e8978e11d83ed96fdfd3417b068530d8f4f2254c6017b85a355caf1f31cf`。它以 `c829820` 为前置，包含原应用本机领先的 4 个提交和迁移的 16 个提交。原工作树中的未提交文件不在其中。已在只有前置提交历史的新仓库中验证导入，检查祖先关系和 Git 对象，再次冻结安装、运行共享测试、Web 测试和 ESLint。两个生产目录与迁移工作树逐字节一致。

换机时单独保管此应用备份。重建快照所需的 One 提交已可从 GitHub 获取，见[交接指南](./progress.md#阶段-6-交接)。使用已有 `c829820`、尚无迁移分支的 Biji 克隆，从 One 根目录执行以下命令。若目标分支已存在，先核对其提交，不要覆盖。

```sh
bundle="$PWD/test-results/stage-6/biji.bundle"
git -C ../weimo-biji bundle verify "$bundle"
git -C ../weimo-biji fetch "$bundle" refs/heads/migration/one-stage6:refs/heads/migration/one-stage6
git -C ../weimo-biji worktree add ../weimo-biji-one migration/one-stage6
git -C ../weimo-biji-one rev-parse HEAD
```

预期为 `3e6efc1442d7441143a5adb6b8266e8d527e7933`。应用可直接在此工作树运行，不需要启动 One。以下脚本从 One 根目录另建两个工作树以重复验收，先按[换机说明](./progress.md)安装 One 依赖及 Playwright 浏览器。

```sh
review="$(mktemp -d)"
git -C ../weimo-biji worktree add --detach "$review/old" d262f61
git -C ../weimo-biji worktree add --detach "$review/one" 7341d22
(
  set -e
  for version in old one; do
    (
      cd "$review/$version"
      pnpm install --frozen-lockfile
      pnpm --filter @weimo/workspace-core test
      cd frontend/web
      pnpm test
      pnpm lint
      pnpm build
      pnpm build:wdf
    )
  done
  old="$review/old/frontend/web/dist"
  new="$review/one/frontend/web/dist"
  node scripts/trials/biji.ts "$old" "$review/nav-old"
  node scripts/trials/biji.ts "$new" "$review/nav-one" --one
  node scripts/trials/biji-workspace.ts "$old" "$review/edit-old"
  node scripts/trials/biji-workspace.ts "$new" "$review/edit-one" --one --compare
  node scripts/trials/biji-compare.ts "$review/nav-old" "$review/nav-one" "$review/edit-old" "$review/edit-one"
  node scripts/trials/biji.ts "$new" "$review/nav-full" --one --full
  node scripts/trials/biji-workspace.ts "$new" "$review/edit-full" --one
  wdf="$review/one/frontend/web/output/biji-wdf"
  node scripts/trials/biji.ts "$wdf" "$review/nav-wdf" --one --full --wdf
  node scripts/trials/biji-workspace.ts "$wdf" "$review/edit-wdf" --one --wdf
)
```

[导航](../scripts/trials/biji.ts)、[工作区](../scripts/trials/biji-workspace.ts)和[对照](../scripts/trials/biji-compare.ts)保留截图、版本、布局和请求记录。本次原始记录在本机 `test-results/stage-6/biji/`，未纳入 Git。`--legacy` 仅用于[阶段 3](./stage-3.md)的旧 API 路径，两份历史生产包也已重放。核对完成后，用 `git -C ../weimo-biji worktree remove "$review/old"` 和同样的 `"$review/one"` 命令移除临时工作树。

## 重建安装来源

在独立且干净的 One `d0ad7e8` 工作树中，用项目指定的 pnpm 执行以下命令，保留完整 manifest 与对应 dist。

```sh
pnpm install --frozen-lockfile
archive="$(mktemp -d)"
pnpm snapshot 0.1.0-preview.5 "$archive"
pnpm snapshot 0.1.0-preview.5 "$archive" --check
python3 -m http.server 43865 -b 127.0.0.1 -d "$archive/0.1.0-preview.5/dist"
```

在另一个终端进入隔离的 Biji `frontend/web` 目录。只对应用中的成品入口执行安装，所有依赖由条目声明。以下命令以单个按钮为例。

```sh
item=http://127.0.0.1:43865/r/0.1.0-preview.5/button.json
pnpm dlx shadcn@4.24.1 add "$item" --dry-run
pnpm dlx shadcn@4.24.1 add "$item" --diff src/components/weimo/button.tsx
```

本次还在临时副本中用官方 CLI 将 12 项还原至 `78cbd26` 的 `0.1.0-preview.4`，核对 47 个文件，再给按钮加入本地标记。对 `preview.5` 运行 `--diff` 能定位该标记，组合 `--dry-run` 前后源码、配置、锁文件摘要不变。撤销试验标记并确认恢复原始摘要后，仅在此一次性副本中使用 `--overwrite` 升级。47 个文件逐一匹配 `preview.5`，工程摘要与最终代码一致。此演练验证了检查步骤，不能据此假定强制覆盖会合并手工修改。

检查所有共享文件和定制差异，确认合并策略后再执行 `add`。本机临时服务只绑定回环地址，验收结束后关闭。
