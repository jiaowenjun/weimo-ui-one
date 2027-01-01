# 阶段 0 · 迁移基准与重放

2027-01-01　[计划](./implementation-plan.md) · [来源和摘要](../tests/migration/golden/versions.json) · [旧版观察值](../tests/migration/golden/observed.json) · [对照截图](../tests/migration/golden/)

## 快照与来源

本次分别保存了工作区 Core 0.4.0、TagTree 0.5.3 的源码、构建、测试、许可与锁文件，原文档站和三个应用已有的静态产物，以及四份按应用锁文件 SHA-512 核验的 npm 包。快照位于工作区的 `.backups/weimo-ui-one/20270101-migration-yjfZYbjq/`，不作为工程输入。One 内仅保留公开版本、相对导入路径、文件摘要、合成用例、滑块截图与观察结果。

| 参照 | 版本与入口 | 核对内容 |
| --- | --- | --- |
| Core | 0.4.0 的 `slider.json` 和 `frosted-icon-button.json` | 使用发给调用者的实际源码。对照文字按钮、图标与胶囊的尺寸和事件见[按钮基准](./style-system.md#按钮与-weimo-ui-core-的对照) |
| TagTree | 工作区 0.5.3 的 `tag-tree.tsx`、`use-tag-tree.ts` | 直接构建源码，解析到同一工作区的 Core 源码，单独对照两个应用的锁定包 |
| Biji | Core 0.3.0、TagTree 0.5.0。`components/biji-side-bar.tsx`、`biji-side-bar.css` | 保留 `--tag-tree-row-body-padding-inline` 默认 3px 的对齐和受控展开、菜单权限。核对 `onSelect` 完整路径、`onExpandedTagsChange` 顺序、重命名和删除后焦点 |
| Douban | Core 0.4.0、TagTree 0.5.2。`site/facet-tree.tsx`、`site/pages/welcome-page.tsx`、`site/login-dialog.css` | `no-action` 纯导航，重复激活由 `onPathSelect` 清空分面。保留真实下载链接，迁出 `.text-button` 的 6px 间距、`.coss-dialog__*` 覆盖与 Esc 回焦 |
| Home | Core 0.4.0。`App.tsx` 的 `topBarLeading` 与 `topBarActions` | 保留材质标签、图标链接、可访问名称、Tab、Enter 与新窗口语义。旧实现依赖 `icon-button-model`、`icon-button.css` 和背景钩子 |

**数据边界。** 在无账号、拦截远端网络及 API 的浏览器中打开了原 Core 按钮和滑块页、标签树页以及 Biji 登录、Douban 欢迎与 Home 首页。已有静态产物可能滞后于应用源码，例如 Home 快照的导航内容与当前源文件不同。静态快照用于重放页面，不证明锁定依赖已在整站跑通。应用包对照只固定 Core 和 TagTree，复用本地 React 和原语。登录后流程、真实数据和页面级迁移属于阶段 3。

**Home 补充快照。** 使用本地已装依赖和原 Vite 配置，把当前源码另行构建到归档的 `home-current/`。以其为静态根目录，已在 Chromium 核对 GitHub 图标链接具有可访问名称、可聚焦且 `target="_blank"`。原样式压缩出现未识别 `@theme` 的警告，构建成功。此快照单独保存，不覆盖 `pages/` 下的历史首页。

## 审核过的行为

Chromium 159.0.8154.6 与 WebKit 27.2，视口 1050 × 760，DPR 1。合成标签来自[同名日记、零计数和禁用菜单样例](../tests/components/tag-scenarios.ts)。

| 类型 | 输入和操作 | 观察值与 One 契约 |
| --- | --- | --- |
| 保留 | 统一盒模型，滑块 0 / 50 / 100，浅色和深色，关闭过渡 | 每个浏览器 6 张 200 × 60 的 PNG。轨道区 140px，滑块直径 14px |
| 保留 | 初始 50，聚焦后依次按右、左、Home、End，点击中心 | 每步只有一次数值变更，顺序为 `51、50、0、100、50` |
| 修复 | 无全局重置，滑块保留 2px 边框 | 旧值 18px，One 由组件自己保证 14px |
| 恢复 | 白色容器叠放黑色 150 × 90 Canvas，上方有磨砂按钮 | Core 两个主题都判断为深色。迁移前 One 判断为浅色，应恢复浅色前景。新增明确标注与不可读媒体回退测试 |
| 修复 | `expandedTags=[]`，父组件不采纳请求，点击「展开 写作」，370ms 后观察 | 三个版本都请求展开一次并显示展开。One 保留请求，显示必须等待父组件回传 |
| 修复 | 显式展开集合为空，选中「写作/日记」，尝试收起「写作」 | 三个版本都仍然展开且发出展开请求。One 应保持可见且不发无效请求。[反例与新期望](../tests/migration/contract.test.ts) |
| 新增 | 旧入口和新 CSS 并存 | 即便 CLI 及构建成功也要识别实际入口和样式，拒绝把旧版计作升级成功 |

## 重放与复采

在 One 根目录执行。仅提供归档的静态页面子目录。使用隔离浏览器，保持离线业务数据，避免与实际服务交互。

```sh
snapshot=../.backups/weimo-ui-one/20270101-migration-yjfZYbjq
python3 -m http.server 4187 --bind 127.0.0.1 --directory "$snapshot/pages"
```

访问 `/weimo-ui/core/components/button/`、`/weimo-ui/core/components/slider/`、`/weimo-ui/tagtree/`、`/biji/`、`/douban/`、`/`。最小场景为 `/replay/core/?reset&mode=dark&value=50`，去掉 `reset` 对照无重置宿主。标签树用 `/replay/biji/?controlled` 或 `?held`，将 `biji` 换成 `douban` 或 `tagtree` 可对照其他版本。在浏览器控制台读取 `window.trace` 的回调记录。

只有重新采集时才需要同级工程、原 Core 开发依赖、站点及应用构建和 npm。新建空目录，将产物与已审核记录分开，先对比版本和测试输入，再逐个核对差异及截图。脚本不会刷新仓库中的基准。

```sh
next=$(mktemp -d)
node scripts/capture-migration.mjs "$next"
node scripts/replay-migration.mjs "$next"
pnpm exec prettier --write --config .prettierrc.json "$next/versions.json" "$next/observed/observed.json"
diff -u tests/migration/golden/versions.json "$next/versions.json"
diff -ru -x versions.json tests/migration/golden "$next/observed"
```


## 阶段 1 的方法与证据

### 滑块试迁

[试验入口](../tests/migration/slider/slider.tsx)和[局部样式](../tests/migration/slider/slider.module.css)从 Core 0.4.0 的 `src/components/controls/slider` 迁入。保留原生 range、受控回调、轨道几何及原有明暗值，改成 CSS Modules、局部变量、明确的盒模型和 One 焦点色，支持减少动态效果。只在[隔离测试](../tests/migration/slider.test.ts)中构建候选，不提供公开安装地址。正式滑块的步长、禁用、零区间、触摸与动画中断在阶段 4 验证。

试装发现 shadcn 4.24.1 会去掉本例首个 `import` 前的注释。把来源和完整 MIT 许可放在导入之后，再核对安装结果与源码字节。重复安装后必须内容一致，宿主包清单和锁文件不变。最小宿主复验截图，若底层 PNG 编码或边缘抗锯齿不同，按像素复核并报告差异。单通道变化大于 6 的像素不能超过 12 个，尺寸与事件独立精确断言。

旧入口冲突的[交互式复现记录](./core-migration-assessment.md)保留。日常测试使用真实 CLI 安装和预演，再用合成旧入口构造拒绝覆盖后的混合目录，验证摘要不符、构建仍成功且实际渲染检查拒绝旧版，避免 CI 等待交互输入。

### 磨砂修复

![同一背景上 Core、修复前和修复后按钮对照](./research/glass-migration.png)

[生产构建回归](../tests/migration/glass.test.ts)在修复前的 Chromium 与 WebKit 都捕捉到黑色 Canvas 被误判为浅色。修复后同源黑色图片和画布使用浅色前景，显式标记可以覆盖结果。测试通过本地拦截模拟未授权的跨域图片，使用不透明回退。切回可读图片后恢复正确前景。实现沿用原有安装入口，五点取样参考 Core 的 `frosted-surface-model.ts`，以私有小画布回读，避免修改业务画布。

[按钮样式](./style-system.md#磨砂底图与降级)列出不适合自动判断的背景。滚动试验在 10 个动画帧内分发 80 次滚动通知，两组各有两个按钮。预期每组每帧一次回读，共 20 次。关闭胶囊磨砂后继续分发，预期 0 次。耗时仅记录 `getImageData`，不等于整页滚动耗时或浏览器绘制延迟。
