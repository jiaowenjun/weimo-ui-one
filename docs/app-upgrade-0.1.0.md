# 应用升级到 One 0.1.0

2027-01-02。桌面使用 Node 26.11.1。先对照[正式版归档](./registry-release.md)校验 [Registry 索引](https://weimo.ink/one/r/0.1.0/registry.json)与 23 个条目的 HTTPS 响应，24 份文件均匹配 `v0.1.0`（`ed87c21`）。保留两个应用各自的 [preview.7 归档与旧分支](./stage-6-acceptance.md)。下述升级使用同级的独立工作树和各仓库的本地分支 `upgrade/one-0.1.0`。不改变应用 main、线上站点及数据。

## 安装与比对方法

在各自的 `frontend/web` 使用官方 shadcn 4.24.1。先逐字节核对已安装文件与对应 preview.7 清单，再预演每个成品入口。以下以统计为例。

```sh
REGISTRY=https://weimo.ink/one/r/0.1.0
pnpm dlx shadcn@4.24.1 add "$REGISTRY/stats.json" --dry-run
pnpm dlx shadcn@4.24.1 add "$REGISTRY/stats.json" --diff src/components/weimo/stats.module.css
```

逐项核对目标文件、共享文件及定制内容。仅对已核准且与旧版一致的入口使用 `add "$REGISTRY/stats.json" -y --overwrite`，有定制时先人工合并。每项变更独立复装、构建、验收、提交。其余入口普通安装，内容相同不生成空提交。最后对 12 个完整 URL 组合预演、安装并重复安装，核对全部文件、依赖、组件配置、锁文件和 Git 状态。

在独立副本用冻结锁文件构建两个版本。Playwright 运行真实宿主生产包，用本机固定响应隔离业务请求，禁止外部请求。Chromium 和 WebKit 各测桌面浅色和模拟触摸深色。对比接口路径及次数、资源请求和 gzip 字节数、布局、焦点与截图。下述体积按浏览器实际加载的文件逐个 gzip 后相加，区别于整站构建预算。

## Douban

`../weimo-douban-one-010` 从 `8570ab9` 升级至 `dfd2295`。12 个直接入口沿用 [Web 清单](./stage-6.md)，38/38 份文件等于正式版。9 个入口无差异。无宿主代码、运行依赖或锁文件变更。pnpm 12.5.1 每项运行冻结安装、peers、18 项测试、lint、oxlint 零警告检查、TypeScript 和 Vite 生产构建。

| 提交 | 结果 |
| --- | --- |
| `cba5013` stats | 统计标签浅色由 #bdbdbd 改为 #707070，深色由 #595959 改为 #969696 |
| `95ee543` heatmap | 月份使用相同配色，热力图数据、网格和交互保持 |
| `4776449` card | 内置箭头提高对比度。列表使用自定义折叠按钮，实测外观、位置及 280ms 标题动画保持 |
| `dfd2295` 文档 | 记录正式地址、复装与回退步骤 |

导航、列表、分页重试、手动操作、同步共 20 组对照通过，依次为 11、13、14、13、12 次 API 调用。额外验证分面与面包屑、评分、按钮及下载链接、CSV、抽屉和内层弹窗回焦、通知。触摸行高 44px，保留中性圆角底色。首次截图捕获标签切换中的过渡帧，改为等动画结束再复查。稳定截图的可见差异集中在统计标签和月份，另有少量抗锯齿像素。JS gzip 保持 182,180 字节，CSS 从 12,003 增至 12,014 字节。

下例从 One 根目录运行，先把 `old`、`new` 设为基线和升级后的 Douban 工作树绝对路径。

```sh
node scripts/trials/douban-compare.ts "$old/frontend/web/dist" "$new/frontend/web/dist" "$(mktemp -d)" --from-preview7
```

从仅含 main 的全新副本导入增量备份、切回 `8570ab9`、再恢复 `dfd2295`。三轮均执行上述检查，dist 与对应版本逐文件一致。本机 `test-results/one-0.1.0/douban-0.1.0.bundle` 的 SHA-256 为 `226a4c0e85f0d7400e48ae0720b490d6f93207e8521f9569d4de117e7e9b795e`。

## Biji

Douban 完成三轮导入、回退和恢复后，Biji 从 `46bb978` 新建 `../weimo-biji-one-010`，升级至 `d90a9a2`。普通版和 WDF 版共用一套 Web 源码，分别构建并测量。保留原工作树内未提交的 Skyline 私有配置，前后摘要一致。12 个直接入口沿用 [Biji 清单](./stage-6-biji.md)。8 个入口无差异，合装与重复安装后 47/47 份文件匹配正式版。依赖、根锁文件、组件配置与业务代码未变。

| 提交 | 独立复验 |
| --- | --- |
| `123a006` stats | 个人页笔记、字数、天数与标签排版 |
| `27e61ac` heatmap | 月份和统计标签在两种配色下与 Douban 的新色值一致，91 日网格、点击当天和清空筛选可用 |
| `aeda9a6` card | 内置箭头更新。登录面板、引用卡片未使用该箭头。先移开指针，等登录按钮 160ms 颜色过渡完成再取值，稳定样式、尺寸及位置一致 |
| `3fc6627` menu | 复现并验证“更多 → 排序方式”连续按 Escape，关闭后可重开并按从旧到新排序 |
| `d90a9a2` 文档 | 记录正式来源、两套路径及回退点 |

每项均用 pnpm 11.9.0 冻结安装，运行共享工作区 6 项测试、Web 17 项测试、契约脚本、类型检查、peer 检查、ESLint 零警告和两版生产构建。Vite 仍提示存在大于 500 kB 的分块。登录、游客和个人工作区 gzip 分别从 100.5 / 321.0 / 334.5 变为 100.5 / 321.2 / 334.6 KiB，满足原有 115 / 455 / 455 KiB 限制。

### 行为与资源

- 普通版 `/biji/api/` 与 WDF 版 `/biji-wdf/api/` 分别运行 16 组对照。个人标签、游客、登录和笔记操作分别为 16、0、5、22 次 API 请求。两版与自身基线的 URL、次数和资源请求数相同。游客只可重命名，个人标签保持受控展开、子路径重命名、删除取消回焦和确认后返回父标签。选中行保持 8px 圆角、无阴影的中性底色。触摸侧栏位置、面包屑和日期筛选通过。
- 在普通版 preview.7 的 Chromium 桌面另做连续 Escape 测试。第二次按键落在子菜单退场期间，父菜单仍显示，焦点没有返回“更多”。正式版两套路径在 Chromium 和 WebKit 的桌面与模拟触摸环境下均逐层返回“排序方式”和“更多”。此检查独立于标签菜单，未改变访客权限。
- 附加验证登录存储隔离、翻页重试、编辑标签栏、引用与批注、编辑和新建失败后保留草稿、游客本地写入。390px 侧栏在点击、模拟触摸、正常动画、减少动态效果、立即及稳定后关闭的组合下，两版合计 32 次回焦通过。

| 浏览器实际加载 | 普通版 JS gzip 字节 | WDF 版 JS gzip 字节 | JS / CSS 请求数 |
| --- | ---: | ---: | ---: |
| 登录进入工作区、个人标签、笔记 | 324,959 → 325,095 | 324,962 → 325,098 | 6 / 2 |
| 游客 | 311,060 → 311,196 | 311,067 → 311,203 | 4 / 2 |

两版 CSS 均从 17,901 增至 17,910 字节，连同 JS 每次合计增加 145 字节。Douban 对照 52 对截图，两版 Biji 各 40 对。差异主要在统计标签和月份。两处文字区域之外，三组截图分别有 45、39、45 个像素存在差异，单个 RGB 通道偏差最大分别为 4、5、6。未发现布局或选中态漂移。

One 的 `6671e99`、`07e289b` 增加本次应用对照能力。两版 Biji 沿用阶段 6 报告重放旧规则也通过。One 另通过格式、类型检查、生产构建和 Registry 校验，运行了 Registry 30 项、键盘交互与展示/统计/弹层 20 项、混装升级 1 项、版本与回退 3 项。使用 `3cd7d33`、`a835ab5` 按[实版本演练命令](./progress.md#复验升级部署和回退)运行，两个演练快照、两套 preview.7 和正式版原件均通过校验。

从仅含 main 的全新克隆导入 `d90a9a2`，回退 `46bb978`，再恢复 `d90a9a2`。三轮均按对应根锁文件冻结安装并运行上述全部宿主检查。`dist` 和 `output/biji-wdf` 的六次产物对照均逐文件一致。本机 `test-results/one-0.1.0/biji-0.1.0.bundle` 的 SHA-256 为 `55be97c1e1ac204c7a7f1cef7be1863f2abdbf4e9a3e1198af20e1a5d09bbc36`。

### Biji 的对照复验

在两个工作树根目录分别用 pnpm 11.9.0 冻结安装，再执行应用 `frontend/web/README.md` 的检查、`pnpm build` 与 `pnpm build:wdf`。从 One 根目录运行下列命令，`old`、`new` 指向两个 Biji 工作树的绝对路径。两侧都使用 `--one`，避免用首次迁移前的 40px 触摸高度、旧游客权限判断 preview.7。编辑对照使用 `--compare` 保持操作相同，失败重试单独运行。

```sh
(
  set -eu
  reports=$(mktemp -d)
  for site in main wdf; do
    set --
    suffix=dist
    if [ "$site" = wdf ]; then
      set -- --wdf
      suffix=output/biji-wdf
    fi
    a="$old/frontend/web/$suffix"
    b="$new/frontend/web/$suffix"
    out="$reports/$site"
    node scripts/trials/biji.ts "$a" "$out/nav-old" --one --preview7 "$@"
    node scripts/trials/biji.ts "$b" "$out/nav-one" --one --release "$@"
    node scripts/trials/biji-workspace.ts "$a" "$out/edit-old" --one --compare "$@"
    node scripts/trials/biji-workspace.ts "$b" "$out/edit-one" --one --compare --release "$@"
    node scripts/trials/biji-compare.ts "$out/nav-old" "$out/nav-one" "$out/edit-old" "$out/edit-one" --from-preview7
    node scripts/trials/biji.ts "$b" "$out/nav-full" --one --full --release "$@"
    node scripts/trials/biji-workspace.ts "$b" "$out/edit-full" --one --release "$@"
    node scripts/trials/biji-drawer.ts "$b" "$out/drawer" "$@"
  done
)
```

## 换机与回退

两个增量 bundle 和验收日志存放在 One 的 `test-results/one-0.1.0/`，不跟踪进 Git。换机另行复制备份，先核对上文摘要。应用升级以各自的 preview.7 为前置提交。以下从应用根目录执行，示例为 Douban，Biji 对应替换 `app` 和 `base`。在未导入升级分支的新克隆内验证并取回提交，不会重置当前工作树。

```sh
app=douban
base=8570ab9d5587395231cc3110dff3fe989189eb8c
# Biji 使用 app=biji 和 base=46bb97801525138eb77a29746d799b21c2e9c066
bundle="../weimo-ui-one/test-results/one-0.1.0/$app-0.1.0.bundle"
git bundle verify "$bundle" &&
git fetch "$bundle" refs/heads/upgrade/one-0.1.0:refs/heads/upgrade/one-0.1.0
```

在已有本地升级分支的仓库中，从这里开始。按各工作树的 Web README 复验，分别使用该提交的宿主、组件、锁文件和构建配置。

```sh
review=$(mktemp -d)
git worktree add --detach "$review/preview7" "$base"
git worktree add --detach "$review/release" upgrade/one-0.1.0
```

应用源码已包含安装结果，撤回时无需旧私有 Registry 服务。回退不涉及线上数据库、API 版本或站点切换。历史发布与线上恢复步骤仍见[应用发布与恢复](./stage-7-decision.md#应用发布与恢复)。
