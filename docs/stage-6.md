# 阶段 6 · Douban Web 退出旧 UI 依赖

[阶段 6 整体验收](./stage-6-acceptance.md) · [Biji Web 的双路径验收和回退](./stage-6-biji.md)

2027-01-01。One 的 [GitHub Actions](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53121814595) 在 `5c6bac5` 五项全过后，从 Douban 的 `5a68873` 新建同级工作树 `../weimo-douban-one`。迁移限于 `frontend/web`。本地分支 `migration/one-stage6` 的应用代码为 `22b7a55`，交接说明为 `aca3274`。原应用主线、阶段 3 的 `trial/one-stage3` 和生产环境保留。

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
- 最终 `pnpm lint` 退出码为 0，仍有 11 条警告，来自交付源码中的 React Hook 依赖、ref 读取、effect 更新、可变引用和组件导出。未关闭规则或在宿主修改分发文件。后续 One `d0ad7e8` 已调整源头实现。[隔离升级复验](./stage-6-acceptance.md#用当前-one-复装)中警告清零，交接分支仍锁定 `preview.3`。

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

**换机**　应用提交不随 One 下载。当前机器的增量备份位于 One 根目录下的 `test-results/stage-6/douban.bundle`，不纳入版本控制。换机前单独保存此文件及本地 One 验收提交。在新机器的 One 根目录放回备份，确认同级 Douban 已有基准 `5a68873` 且目标分支尚不存在，再执行以下命令。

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
