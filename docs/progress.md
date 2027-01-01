# 开发进度与 Mac 换机指南

2027-01-01 · `main` · 阶段 2 [9f321d7](https://github.com/jiaowenjun/weimo-ui-one/commit/9f321d7d9b0c31eb75e5c819be584e39f92273ee)

**下一步从阶段 3 的 Douban 分面筛选开始。** 阶段 0–2 已通过本地验收。One 可以独立构建和试装，Douban、Biji 仍使用原组件。GitHub 存放源码，正式文档站和版本化 Registry 尚未部署。`example.invalid` 仅作占位。

## 在另一台 Mac 启动

**日常开发、构建和完整验收只需克隆 `weimo-ui-one`。** 对照原版组件时再克隆旧仓库 `weimo-ui`，其中已包含 Core、TagTree 等子项目。阶段 3 的真实应用试接另需 Douban 和 Biji，见文末。

准备 Git、Node.js（含 npm）和 pnpm。以 [package.json](../package.json) 的版本声明为准。此次复验使用 Apple Silicon、Node.js 26.14.0、npm 11.21.3 和 pnpm 12.26.0。若未安装 pnpm，可用 `npm install --global pnpm@12.26.0`。

```sh
git clone https://github.com/jiaowenjun/weimo-ui-one.git
cd weimo-ui-one
git log -2 --oneline
pnpm install --frozen-lockfile
pnpm exec playwright install chromium webkit
pnpm build
pnpm check:registry
pnpm preview --host 127.0.0.1 --port 4173 --strictPort
```

打开 [标签树](http://127.0.0.1:4173/components/tree/)、[标签面包屑](http://127.0.0.1:4173/components/breadcrumb/) 或 [按钮](http://127.0.0.1:4173/components/button/)。展开「按需安装」可复制当前站点的命令。试装时保持预览服务运行，在已初始化 shadcn 的**宿主项目**里执行命令。端口被占用时改用空闲端口，命令以站点显示为准。

日常开发用 `pnpm dev`。站点热更新后，若要让安装结果也包含最新源码，在另一个终端执行 `pnpm build:registry`。生产预览读取 `dist/`，变更后重新 `pnpm build` 并刷新。切换机器时重新安装依赖和浏览器，构建产物由源码生成。

## 当前可用范围

| 入口 | 实现与示例 | 复核重点 |
| --- | --- | --- |
| `button` | [Button](../registry/weimo/button.tsx) · [预览](../site/ButtonPage.tsx) | 文本、图标与胶囊共用入口。检查禁用、移除、磨砂背景与降级 |
| `tree` | [TagTree](../registry/weimo/tree.tsx) · [状态计算](../registry/weimo/_internal/tree-state.ts) · [分面](../site/examples/facets.tsx) | 按 `children` 定层级。受控展开等待宿主回传，选中项的祖先保持可见。纯导航不请求行菜单 |
| `breadcrumb` | [TagBreadcrumb](../registry/weimo/breadcrumb.tsx) · [联动](../site/examples/linked.tsx) | 上级返回完整路径，省略菜单保留中间层级，非路径层级使用 `items` |

仅通过官方 shadcn CLI 分发。[registry.json](../registry.json) 是安装清单，`registry/weimo/` 是站点和安装共用的源码。行、菜单和共享主题随需要它们的组件交付。滑块仍是迁移测试样例。Agent、OCR 及下载的调研项目源码均不在交付范围。

**视觉复核**　在深浅主题下选择「研究 / 论文 / 已发表」，移开指针。三级行缩进 42px，圆角 8px，只有一层中性底色，左侧无亮条。点击面包屑「研究」可返回上级。窗口宽度低于 700px 时检查侧栏与遮罩同步进退。站点沿用 Core 的简洁预览卡，说明和源码默认收起。

## 验收与定位

- 完整复验运行 `pnpm check`，需访问 npm 和 shadcn 预设服务。阶段 2 最终本机复验共 56 项通过。远端结果见 [GitHub Actions](https://github.com/jiaowenjun/weimo-ui-one/actions/workflows/verify.yml)。
- 快速复验运行 `pnpm build && pnpm check:registry && pnpm test:site`。只排查选中行和路径时，构建后运行 `node --test tests/components/tags.test.ts`。
- Linux WebKit 冷启动时可能在第一次悬停前等待稳定帧超时。`test:site` 逐文件执行，首个文本按钮悬停最多等待 15 秒。Chromium 磨砂回归分别模拟「降低透明度」开启和关闭，核对不透明底色和正常磨砂前景。
- CI 在 Linux 执行 `pnpm check:delivery`（50 项），在 macOS 执行 `pnpm build && pnpm test:migration`（6 项）。滑块截图基准采自 macOS。Linux WebKit 对比浅色 0 值截图时出现 20 个差异像素，超过 12 个的上限。保留原图和阈值，在采集平台复验。Mac 本地仍可用 `pnpm check` 一次跑完。
- [验收记录](./migration-baseline.md#阶段-2-的标签导航验收)包含安装增量、行为差异与回退方式。[交付契约](./registry-delivery.md)说明如何核对实际落盘文件。CLI 退出成功后仍需确认文件和导入路径。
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

## 阶段 3 从哪里接手

阶段 3 才需要应用源码。可从 One 根目录创建两个相互独立的试接副本。下面两个提交的锁文件和 35 份入口源码摘要与 [versions.json](../tests/migration/golden/versions.json) 一致。若应用已向前开发，先记录差异，保留现有工作区。

```sh
git clone https://github.com/jiaowenjun/weimo-douban.git ../weimo-douban-one-trial
git -C ../weimo-douban-one-trial switch -c trial/one-tree 5a68873b677002b6452b901638eab5615e57a210
git clone https://github.com/jiaowenjun/weimo-biji.git ../weimo-biji-one-trial
git -C ../weimo-biji-one-trial switch -c trial/one-tree c8298205343ef35e13fedda77b82b36e29e84bc4
```

1. **先测 [Douban 5a68873](https://github.com/jiaowenjun/weimo-douban/tree/5a68873b677002b6452b901638eab5615e57a210/frontend/web)**。在 `frontend/web` 执行 `pnpm install --frozen-lockfile` 和 `pnpm build`，记录原版基线。在隔离页面试装 `tree`，从 `src/site/facet-tree.tsx` 开始。把 `TagTreeNode` 对应到 `TagNode`，用 `label` 命名，省略菜单回调即可纯导航。保留应用的 `byTag` 映射、重复选择清空和受控展开。另验欢迎页下载链接、登录弹窗及 Esc 回焦。
2. **再测 [Biji c829820](https://github.com/jiaowenjun/weimo-biji/tree/c8298205343ef35e13fedda77b82b36e29e84bc4/frontend/web)**。在应用根目录使用该项目指定的 pnpm 11.9.0，执行 `pnpm install --frozen-lockfile` 和 `pnpm --filter biji-react build`。在 `frontend/web/src/components/biji-side-bar.tsx` 区分范围导航和标签管理，核对菜单权限、重命名后的后代路径、删除回焦和侧栏对齐。
3. **记录和回退**。对两端分别保存生产构建结果、截图、键盘与触摸操作、请求和体积变化。按[阶段 3 计划](./implementation-plan.md)用两份候选版本演练升级、撤销条目、远端重装和回退。保留宿主改动，先预演再合并。上一阶段 One 基线为 `c6eafe0`，可用 `git worktree add --detach ../weimo-ui-one-stage1 c6eafe0` 单独复验。

后续顺序、发布门槛和候选范围分别见[实施计划](./implementation-plan.md)、[源码架构](./source-architecture.md)与[组件清单](./component-inventory.md)。
