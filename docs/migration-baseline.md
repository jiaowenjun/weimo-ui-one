# 迁移基准与重放

2027-01-02　[阶段 7.4 应用交付基准](#阶段-74-应用交付基准) · [计划](./implementation-plan.md) · [来源和摘要](../tests/migration/golden/versions.json) · [旧版观察值](../tests/migration/golden/observed.json) · [对照截图](../tests/migration/golden/)

## 阶段 8.2 Home 基准

[独立 Home](https://github.com/jiaowenjun/weimo-home/tree/d67a34a) 的原提交为 `d67a34a81593961e62452d8fbc18285c06ff6324`。使用 Node 24.14.1、pnpm 11.9.0、Vite 8.1.4、TypeScript 6.0.3。原锁文件 SHA-256 为 `4c740dcdbcd01e4c9d02a91a11900e89c84b1d2a71aab18cddadb0db06f3defe`。从 Core 0.4.0、Template 0.4.9 和 Base UI 1.9.0 迁至正式 `mini-site`。正式 JSON SHA-256 为 `72746ff09e4558861bb43336ce9f10c9436ca7cb1fbe24fd706cf7a1a08d4f6a`。[已上线的 `4e5043a`](./stage-8-home.md#上线与回退) 的新锁文件 SHA-256 为 `dc97d9285d9affcea8c0c586f0aa6f6ac41ba43b40e2f24e7c2891520424ab75`。见[逐项验收和恢复](./stage-8-home.md)。

## 应用升级到正式 Registry 的基准

2027-01-02。[0.1.0 验收记录](./app-upgrade-0.1.0.md)以升级前两款应用的 preview.7 为基线。Douban `8570ab9` → `dfd2295` 只更新三个组件样式和说明，Biji `46bb978` → `d90a9a2` 另更新 `menu.tsx`。两款应用从固定公网版本安装，各自的 `upgrade/one-0.1.0` 已快进合入 main。保留旧截图和请求记录。此次对照的两侧均为 One，触摸行都应为 44px。Biji 两版的游客标签菜单均只提供重命名。

## 阶段 7.2 的有意差异

[使用环境复验](./stage-7-environments.md)保留 Core 卡片的 16px 分区间距、原菜单退场动画和 TagTree 中性选中底色。以下差异在 `preview.7` 之后出现，旧截图和事件基准继续保留。

- `card` 折叠箭头和 `heatmap` 月份、`stats` 数据标签提高对比度。原版统计信息沿用占位符颜色，未达到普通文字的对比度要求。文档预览小字和菜单图标的颜色随站点修正。
- `menu` 在动画仍进行时也能连续逐层 Esc 退出。共享源码还随 `image-viewer` 和 `image-uploader` 安装。升级时合并同一份 `weimo/menu.tsx`，检查宿主自定义菜单和回焦。
- 对两份应用归档分别核对。共 6 个 JSON 变化，去重后是上述 3 个样式文件和 1 个菜单文件。索引、另外 17 个条目、目标路径和直接依赖声明不变。阶段 7.2 时两款应用继续使用原归档。

## 快照与来源

本次分别保存了工作区 Core 0.4.0、TagTree 0.5.3 的源码、构建、测试、许可与锁文件，原文档站和三个应用已有的静态产物，以及四份按应用锁文件 SHA-512 核验的 npm 包。快照位于工作区的 `.backups/weimo-ui-one/20270101-migration-yjfZYbjq/`，不作为工程输入。One 内仅保留公开版本、相对导入路径、文件摘要、合成用例、滑块截图与观察结果。

| 参照 | 版本与入口 | 核对内容 |
| --- | --- | --- |
| Core | 0.4.0 的 `slider.json` 和 `frosted-icon-button.json` | 使用发给调用者的实际源码。对照文字按钮、图标与胶囊的尺寸和事件见[按钮基准](./style-system.md#按钮与-weimo-ui-core-的对照) |
| TagTree | 工作区 0.5.3 的 `tag-tree.tsx`、`use-tag-tree.ts` | 直接构建源码，解析到同一工作区的 Core 源码，单独对照两个应用的锁定包 |
| Biji | Core 0.3.0、TagTree 0.5.0。`components/biji-side-bar.tsx`、`biji-side-bar.css` | 保留 `--tag-tree-row-body-padding-inline` 默认 3px 的对齐和受控展开、菜单权限。核对 `onSelect` 完整路径、`onExpandedTagsChange` 顺序、重命名和删除后焦点 |
| Douban | Core 0.4.0、TagTree 0.5.2。`site/facet-tree.tsx`、`site/pages/welcome-page.tsx`、`site/login-dialog.css` | `no-action` 纯导航，重复激活由 `onPathSelect` 清空分面。保留真实下载链接，迁出 `.text-button` 的 6px 间距、`.coss-dialog__*` 覆盖与 Esc 回焦 |
| Home | Core 0.4.0。`App.tsx` 的 `topBarLeading` 与 `topBarActions` | 保留材质标签、图标链接、可访问名称、Tab、Enter 与新窗口语义。旧实现依赖 `icon-button-model`、`icon-button.css` 和背景钩子 |

**数据边界。** 在无账号、拦截远端网络及 API 的浏览器中打开了原 Core 按钮和滑块页、标签树页以及 Biji 登录、Douban 欢迎与 Home 首页。已有静态产物可能滞后于应用源码，例如 Home 快照的导航内容与当前源文件不同。静态快照用于重放页面，不证明锁定依赖已在整站跑通。应用包对照只固定 Core 和 TagTree，复用本地 React 和原语。阶段 3 在真实应用生产构建上检查登录后流程和页面迁移，采用可重放的合成数据，未接入线上用户数据。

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

[试验入口](https://github.com/jiaowenjun/weimo-ui-one/blob/50cb37a/tests/migration/slider/slider.tsx)和[局部样式](https://github.com/jiaowenjun/weimo-ui-one/blob/50cb37a/tests/migration/slider/slider.module.css)从 Core 0.4.0 的 `src/components/controls/slider` 迁入。保留原生 range、受控回调、轨道几何及原有明暗值，改成 CSS Modules、局部变量、明确的盒模型和 One 焦点色，支持减少动态效果。只在[隔离测试](../tests/migration/slider.test.ts)中构建候选，不提供公开安装地址。正式滑块的步长、禁用、零区间、触摸与动画中断已在[阶段 4](./stage-4.md)验证。

试装发现 shadcn 4.24.1 会去掉本例首个 `import` 前的注释。把来源和完整 MIT 许可放在导入之后，再核对安装结果与源码字节。重复安装后必须内容一致，宿主包清单和锁文件不变。最小宿主复验截图，若底层 PNG 编码或边缘抗锯齿不同，按像素复核并报告差异。单通道变化大于 6 的像素不能超过 12 个，尺寸与事件独立精确断言。

旧入口冲突的[交互式复现记录](./core-migration-assessment.md)保留。日常测试使用真实 CLI 安装和预演，再用合成旧入口构造拒绝覆盖后的混合目录，验证摘要不符、构建仍成功且实际渲染检查拒绝旧版，避免 CI 等待交互输入。

### 磨砂修复

![同一背景上 Core、修复前和修复后按钮对照](./research/glass-migration.png)

[生产构建回归](../tests/migration/glass.test.ts)在修复前的 Chromium 与 WebKit 都捕捉到黑色 Canvas 被误判为浅色。修复后同源黑色图片和画布使用浅色前景，显式标记可以覆盖结果。测试通过本地拦截模拟未授权的跨域图片，使用不透明回退。切回可读图片后恢复正确前景。实现沿用原有安装入口，五点取样参考 Core 的 `frosted-surface-model.ts`，以私有小画布回读，避免修改业务画布。

[按钮样式](./style-system.md#磨砂底图与降级)列出不适合自动判断的背景。滚动试验在 10 个动画帧内分发 80 次滚动通知，两组各有两个按钮。预期每组每帧一次回读，共 20 次。关闭胶囊磨砂后继续分发，预期 0 次。耗时仅记录 `getImageData`，不等于整页滚动耗时或浏览器绘制延迟。

## 阶段 2 的标签导航验收

2027-01-01　以工作区 TagTree 0.5.3 为迁入基准。完整版本与两个应用的反例仍保留在前文。交付文件不依赖旧仓库。实测采用 One 文档站、隔离宿主和合成数据，尚未替换 Biji 或 Douban 的依赖。

### 来源与决定

| 旧实现 | 本阶段处理 | 复验入口 |
| --- | --- | --- |
| `src/components/tag-tree/tag-tree-model.ts` 和 `use-tag-tree.ts` | 保留完整标签、同级互斥、保留后代、展开先于选择的回调顺序。改用父级索引和独立的显式集合，不提前渲染受控请求。原 MIT 许可保存在 `_internal/tree-state.ts` | [状态表](../tests/components/tree-state.test.ts)、[共享反例](../tests/components/tag-scenarios.ts) |
| `tag-tree.tsx`、`tag-tree-row.tsx` 和 `tag-tree.css` | 按原几何重新实现嵌套列表与并列按钮。选中行沿用原站中性底色与圆角，当前标签使用 `aria-current`。行收展改为分支高度及透明度过渡，立即禁止访问退出中的子项。计数使用等宽数字，未接入旧的数字滚动组件 | [交互与故障测试](../tests/components/tree.checks.ts) |
| `src/components/tag-bread/tag-bread.tsx` | 保留完整前缀、首尾和省略菜单，新增显式层级。轮廓宽度过渡 180ms，尊重减少动态效果偏好。沿用 MIT 声明。以主题表面和模糊处理背景，不引入按钮的媒体采样代码 | [路径与树联动](../tests/components/tags.test.ts) |

### 尺寸和操作

在相同 1024 × 850 视口下重放归档的 `/weimo-ui/tagtree/`，对照 One 两个文档页。Chromium、WebKit 四组测量值一致。桌面行高 40px、首级缩进 22px、图标槽 20px、箭头按钮 28px、面包屑高度 30px。其余层级每级增加 20px，最多显示六级引导线。320px 深色触摸模拟中操作区增加至 44px，点击菜单、展开分面、选择剧情和返回省略路径成功。文档页另覆盖 390 / 699 / 700 / 1024px 无横向滚动。这里比较关键尺寸和行为，未做整页逐像素比对。

- 两组原始反例直接在安装后的 `TagTree` 上复测。父级不回传时仅收到一次展开请求，子项仍隐藏。尝试收起当前选中项的祖先时，保持可见且没有展开回调。外部数据先消失再恢复时不发新选择事件。
- 菜单只在可见且有权限的行出现。有自定义操作时可省略内置动作。显式空挂载点不会把菜单放在页面根部。已验证打开期间切换局部品牌和明暗、Esc 回焦、权限撤销、删除后回到父级或相邻项、空树回到容器。挂起和中止脚本请求时可继续选中标签，恢复网络后由用户刷新。
- 对照原站「研究 / 论文 / 已发表」选中行，移除左侧 3px 内阴影。三级缩进 42px，圆角 8px。移开指针后的浅色底为 `#f1f0ee`，深色底为 `#262626`。[选中行回归测试](../tests/components/tags.test.ts)在 Chromium、WebKit 中均先复现再通过。
- 文档站沿用 Core 的预览卡片，安装与代码默认折叠。标签树与面包屑共用原 TagTree 的「写作、研究、归档」场景。桌面初始树面板 380 × 226px，路径与面板间隔 20px。[两种浏览器的回归测试](../tests/components/tags.test.ts)覆盖逐级选择「写作 / 日记 / 晨间」、点击路径返回「写作」和切换到「研究」。另在 320px 深色触摸模拟下将「日记」改为「周记」，核对后代路径同步及恢复初始状态。
- 文档示例验证分类重复选择清空、标签重命名后重映射、删除后回焦。普通路径选择「旅行」回传 `写作/散文/旅行`。显式层级从 `book/year/2020/fiction` 返回 `book`，中间不虚构层级。

### 安装成本与回退

[真实 CLI 复验](../tests/consumer/tags.test.ts)在精简 Vite、Base UI / Nova 与 Radix / Nova 三类宿主运行。逐文件比较安装前后摘要，执行预演、单装、重复安装、严格类型检查和生产构建。两种新入口独立安装时都只新增一个直接运行包 `@radix-ui/react-dropdown-menu`，本次解析为 2.3.3。Vite 宿主关闭 RSC 时，CLI 会移除顶部的 `use client` 指令，故三个入口均按 Vite 客户端源码交付。

| 用法 | 文件数 | JS 增量 | CSS 增量 |
| --- | ---: | ---: | ---: |
| 标签树，纯导航 | 5 | 3,182 B | 2,098 B |
| 标签树，启用菜单 | 5 | 37,806 B | 2,098 B |
| 面包屑，含长路径示例 | 3 | 34,958 B | 1,641 B |
| 标签树与面包屑，含联动示例 | 7 | 38,392 B | 2,543 B |

表中数据按最终样式和[联动示例](../site/examples/linked.tsx)复测。增量相对自带 React 与宿主按钮的精简应用，JS 基准 67,494 B，按 gzip 级别 9 统计，包含对应示例。纯导航和菜单使用相同的两级写作标签，按页面实际请求计数。菜单启用行包含额外的 34,624 B 延迟模块。之前的[条件与静态加载对照](./technology-decision.md#阶段-2-的成品加载复测)使用样式修复前的构建。

另验按钮与树同装、正序、倒序均写入 7 个文件，共享一份主题。树与面包屑同装后，五份文档样例在独立宿主通过类型检查，精简宿主 HTML 声明 `width=device-width, initial-scale=1` 后，在 Chromium 和 WebKit 的 320px 触摸模拟下，从「写作」进入「日记 / 晨间」再点击「写作」返回，路径和选中项双向更新，页面宽度维持 320px。行、状态、菜单和主题没有单独的 JSON。

回退时在独立工作区检出 `c6eafe0`，用原锁文件重建站点与 Registry。已安装的宿主从自己的版本管理还原本次复制的源码及锁文件。保持已被其他入口使用的主题文件。跨版本演练与真实应用试接归入阶段 3。

## 阶段 3 的真实应用基线

应用源码与阶段 0 的锁文件、35 份入口摘要一致。使用 [baseline.ts](../scripts/trials/baseline.ts) 在试接前只读检查，不覆盖旧版截图或测量值。两个宿主分别在独立 Git 工作树接入，使用各自 pnpm 和生产构建。当前 One 可独立重放组件与分发测试。

| 应用 | 原版 | 本机试接分支末次提交 | 验证重点 |
| --- | --- | --- | --- |
| Douban | `5a68873` | `06b9cd7` | byTag 逻辑、URL、选择清空、下载锚点、登录和回焦 |
| Biji | `c829820` | `cdd3f37` | 受控展开、游客菜单、路径重映射、取消和确认删除、回焦、窄屏抽屉 |

两条分支均名为 `trial/one-stage3`，只保存在各自本地仓库。应用原版仍在各自 main。复查旧版时从原版提交新建工作树，保留当前改动。验证脚本、增量、复现条件、实际差异和预览回退点见[阶段 3 验收记录](./stage-3.md)。版本化演练的旧 Registry 来自 One 的 `3cd7d33`，不要用滑块样例代替它。

## 阶段 4 的控件基准

[验收记录](./stage-4.md)以 One `50cb37a` 的三个入口和原仓库 `4ddb134` 的 Core 0.4.0 为起点。用独立导出的原站比较，未改变阶段 1 的滑块截图、历史交互反例或允许差异。复核时在同一浏览器、相同明暗偏好、DPR 1 与 1100 × 850 视口操作，等待页面字体与过渡完成。

| Core 文档路由（相对 `/weimo-ui/core/`） | One 路由 | 复核方式 |
| --- | --- | --- |
| `components/slider/` | `/components/slider/` | 比较 0、50、100 及方向键、端点、点击事件。正式条目直接与[旧版截图](../tests/migration/golden/)比较 |
| `components/labeled-switch/` | `/components/switch/` | 固定在同一整数坐标和底色，截取两态轨道。另量文字框与间距，比较点文字、空格、回车、点轨道的事件 |
| `components/bar/` 的 FloatBar | `/components/toolbar/` | 同一 672 × 80px 预览画布，居中截取 592 × 28px 工具栏。Core 的磨砂层在祖先样式变化时交替平移 0.001px，取其回到原位时的截图。另测按压、换色、焦点和窄屏 |

`pnpm check` 依赖本仓库已审核的滑块基准，以及开关、工具栏的几何和交互断言。跨站截图是开发时的额外实测，不要求 CI 克隆原仓库。跨版本复验分别使用 `3cd7d33` 的树升级差异和 `50cb37a` 的旧版文档及 Registry，见[换机步骤](./progress.md#复验升级部署和回退)。

## 阶段 4 的弹层基准

从同一份 Core `4ddb134` 构建结果分别打开 `components/menu/`、`components/action-dialog/`。对应 One 的 `/components/menu/` 和 `/components/dialog/`。使用 Chromium 和 WebKit，DPR 1，跟随系统浅深色。对照顺序和宿主测量见[阶段 4 记录](./stage-4.md)。

1. 桌面视口 1100 × 850。用相同的 28px 更多操作按钮，固定到左 690px、上 210px。点击后移开指针，等待动画结束。主面板应位于 (538, 244)。悬停「更多」后子面板位于 (709, 320)。核对两级 Esc、选择持久化和实际链接，再在 320px 粗指针下检查点击与溢出。
2. 点击「打开内部对话框」，截取带标题、说明和上下两个磨砂按钮的 `role=dialog` 面板。桌面版位于 (270, 334.25)，切至 375 × 720 后位于 (12, 507)。初始焦点为关闭按钮。原站鼠标打开后 WebKit 退出未稳定回焦，One 统一回到触发器。保存按钮在 One 中可实际提交。
3. 为排除两站文档内容对磨砂层的影响，弹层打开后将背景页面主体透明化，背衬统一为白色或 #121212。Core 磨砂层的刷新位移回零后按元素边界采集静止帧。16 对 PNG 均逐字节相同。日常[站点测试](../tests/components/overlays.test.ts)保留实际页面背景，检查面板几何、材质、关键帧和时间。独立安装后分别检查[菜单](../tests/components/menu.checks.ts)、[对话框](../tests/components/dialog.checks.ts)及[二者嵌套](../tests/release.test.ts)。

## 阶段 4 的展示基准

对照同一份 Core `4ddb134` 生产构建和 One 生产页面。在 macOS 上使用 Chromium 与 WebKit，视口 1100 × 850、DPR 1，分别设置浅色和深色。定格对比和行为测试分开进行。宿主仅安装被测成品，文档站预览可组合已有成品。

| Core 页面 | One 页面 | 复验方式 |
| --- | --- | --- |
| `components/base-card/` | `components/card/` | 使用相同正文、标题后缀、背衬与 700px 宽度，对比元信息展开前后。另测没有标题、操作或底栏时的布局 |
| `components/bar/` | `components/glass-label/` | 比较两档文字和磨砂边框。等待 Core 的 WebKit 刷新位移归零。另测灰度滑块、画布、媒体降级与卸载 |
| `components/magic-number/` | `components/animated-number/` | 比较 1,024 与 1,124 两个终值。另用浏览器时钟记录中间帧和动画中断的位置 |
| `components/bar/` | `components/notice/` | 依次触发短消息和常驻加载，对比保存通知和已完成的进度环。另测时长、重启、状态语义和退场清理 |

28 组中 25 组逐像素一致。Chromium 的深色卡片展开态与短通知明暗两态共 27 个圆角边缘像素相差 1 级 RGB。详见[逐项记录](./stage-4.md#46--内容卡片)。[站点测试](../tests/components/display.test.ts)校验实际布局和动画参数，[安装测试](../tests/consumer/controls.test.ts)按入口运行真实宿主。截图和对照站点只保留在本机。

## 阶段 4 的侧边栏基准

用 Core `4ddb134` 的 [SideBar](https://github.com/jiaowenjun/weimo-ui/blob/4ddb134/packages/weimo-ui-core/src/components/layout/sidebar/sidebar.tsx) 与 One 的 [Sidebar](../registry/weimo/sidebar.tsx) 分别生产构建。macOS、Chromium 与 WebKit、DPR 1，浅色与深色各跑一次。只在隔离目录构建旧站，两份组件使用各自的样式文件。

1. 两站均访问 `components/sidebar/`，视口 1100 × 850。对齐预览元素的像素起点，分别截取空白常驻预览、抽屉触发区和带自定义操作的抽屉。校验 188 × 232px、44px 图标按钮、13px / 560 标题与 15px 抽屉留白。
2. 在独立 React 宿主传入同一段「组件目录」和 `showCloseButton`，正文使用相同字体、浅色 #f6f5f3 或深色 #121212 背衬。视口高 780px，宽度取 1100、701、700、699、390、320px。窄屏点击打开，移开指针，面板四周多取 10px 检查边框和阴影。入场后等待字体就绪和图层稳定，间隔 240ms 再截一次，确认每个抽屉静止帧稳定。
3. 在 390px 宽度复核默认关闭按钮。依次悬停、按下、移到右侧遮罩后松开，等过渡完成再比较。配合[站点](../tests/components/sidebar.test.ts)、[过渡帧](../tests/site.test.ts)和[真实安装](../tests/components/sidebar.checks.ts)核对尺寸、色值、焦点、滑动和滚动。

48 组的具体差异与定位见[侧边栏验收](./stage-4.md#410--侧边栏)。原站、截图和本地对照页均不进入 Git 或安装产物。

## 阶段 5 首组对照

从 `weimo-ui` 的 `4ddb134` 导出 Template、Stats 和依赖工作区，用 pnpm 12.15.0 按锁文件构建。原实现分别取自 `weimo-ui-template/src/components/{site-template,mini-site-template}` 和 `weimo-ui-stats/src/components/{heatmap,stat-group}`。对照版本高于两个应用锁定的子包版本，不能据此断定应用已升级。原始锁版本和[阶段 5 的差异记录](./stage-5.md)一起复查。

- 布局以同一组导航、文案、按钮、卡片和输入框分别挂载旧版和 One。统一宿主字体、输入提示色和背景。固定高度 760px，检查宽度 1100、701、700、699、390 和 320px。390px 时再比较打开的抽屉。单页排版分别量取标题、顶栏按钮、双列与单列卡片位置。
- 统计用宽 290px 的相同容器，视口 390 × 760px。热力图时间固定在上海 2024-03-01，前一天 4 条，另测无记录和今天。统计组从 128、12345、36 更新到 208、31688、89，第二项按万字保留一位小数。单独用浏览器时钟验证 400ms 中间值、重排、反向更新和动画结束。
- 测试以真实旧站构建为对照，One 自身的 CI 仅使用仓库内样例和行为断言。截图按浏览器和明暗模式成对比较，临时工程和图像未加入交付。阶段 3 的应用工作树仍使用当时的试接方案。

## 图片组件对照

基准为 `weimo-ui` 的 `4ddb134` 中 `packages/weimo-ui-image`。使用 `pnpm --filter "weimo-ui-image-site..." install --frozen-lockfile`，按依赖顺序构建 Core、Template、Image 及 Image 的 site。检查 `image-view`、`image-uploader` 和 `canvas-transparency`。旧版未直接提供上传协议，文件提交函数和存储仍归应用决定。

示例图 [image-view.png](../site/assets/image-view.png) 取自原版 Image 文档站的 640 × 480 内嵌 PNG。浏览器比较固定高度 730px，居中容器最大宽度 520px，水平内边距 16px。检查缩略图、详情适应宽度和 100% 原图，另用 800 × 600 可控样例检查平移、终止和尺寸。详见[图片组件验收](./stage-5.md#图片组件)。

上传器对照采用原站的外部操作栏模式，分别截取空态和已选图的面板。去底色对照让两个版本以相同宽度处理同一张 PNG，检查透明背景和暗色前景。另在独立宿主用白底黑块校验边角与中心像素，用第二个本机端口复核跨域拒绝、授权后重试和等待期间切换图源。

## 内容读写基准

对照 `weimo-ui@4ddb134` 的 `packages/weimo-ui-editor`，先构建原 Core 和 Template，再按原锁文件安装 `weimo-ui-editor-site...`，运行 Editor 的 `build`、`test:wdf-card`、`node scripts/editor-schema-contract.mjs`、`test:css-tokens` 与站点构建。以原站 `wdf-sample.ts` 和相同字体、背景、宽度比较明暗两态。Douban 的 `mark-card.tsx` 使用 WdfRender，Biji 的 `note-card.tsx` 与 `pending-create-card.tsx` 使用 WdfCard 和 CardComposer。两者的 Web 锁文件均为 Editor 0.4.2 和 WDF 0.1.0，未改动应用。见[逐项验收](./stage-5.md#文档组件)。

对照卡片时分开验证 700px 的布局断点和 640px 的编辑断点。宽屏检查原位编辑和工具栏，窄屏检查变形、滚动锁及关闭后焦点。新建卡片以原版 `isWdfDocumentEmpty` 为准。单个纯空白段落不上报，多个空段落和空标题保存原有结构。Biji 的创建控制器接收 `onCancel`、`onModeChange` 和 `onExitAnimationEnd`，由宿主设置 `isClosing`。迁入应用前还须核对标签草稿和持久化接口。

## 阶段 6 Douban Web

以应用主线 `5a68873` 的实际生产构建为对照，保留阶段 3 试接分支。One 取 `5c6bac5` 的本地快照 `0.1.0-preview.3`。应用分支 `migration/one-stage6` 完成代码迁移于 `22b7a55`，`aca3274` 只更新 Web 说明。两个版本都从 `frontend/web` 使用 pnpm 12.5.1 冻结安装。

| 应用版本 | pnpm-lock.yaml 的 SHA-256 | UI 与共享依赖 |
| --- | --- | --- |
| `5a68873` | `f5b6f89466ff70d37e6da3d69dc2515d8fb629247a94708544dfed69ff9f41a5` | Core 0.4.0、TagTree 0.5.2、Editor 0.4.2、Stats 0.2.0、Template 0.4.8、Base UI 1.9.0、Lucide 1.63.0 |
| `22b7a55` | `1f2d56404b87d21dcefde79aed8d35e3c6e7bd15d41af794b3006ffe150b9925` | One 12 个入口共 38 份文件、Radix Dialog 1.3.8、Dropdown Menu 2.3.3、Lucide 1.98.0 |

React 和 React DOM 仍为 19.3.1，WDF 仍为 0.1.0。原应用主线、独立试接分支和本地迁移分支分别保存。生产构建回切与恢复均逐字节匹配。实测请求、资源增量、视觉差异和复验命令见[阶段 6 验收记录](./stage-6.md)。

## 阶段 6 Biji Web

应用基准从阶段 3 的 `c829820` 前移至本机已提交的 `d262f61`，保留阶段 3 试接 `cdd3f37`。新增 WDF v1 与测试站专用路径。原锁文件 SHA-256 仍为 `b32174fa20f91a8b5245c14d0c14c23551d9c4e0f0dc5be4b7e16a77d6280de9`。在 `migration/one-stage6` 的 `7341d22`，新值为 `2122d12b2e466879652fe85017f23ea84c2be4af0290f8059aea4860ec432dbd`。应用采用 pnpm 11.9.0，React 与 React DOM 19.3.1、weimo-wdf 0.1.0 保持不变。

| 原有依赖 | 当前调用方和安装入口 |
| --- | --- |
| TagTree 0.5.0 | 个人与游客标签树用 tree，路径用 breadcrumb。标签选择器在 Dialog 内保留宿主草稿和输入法逻辑 |
| Stats 0.2.0 | 统计、日期筛选分别使用 stats 和 heatmap |
| Core 0.3.0、Base UI React 1.9.0 | button、menu、toolbar、dialog、card。分页、宿主色板及滚动观察由 Biji 维护 |
| Editor 0.4.2 | document-card、composer。共享创建逻辑协调异步结果和动画，保留 WDF 与引用字段 |
| Template 0.4.5 | site-shell。保留宿主标题、登录态与系统主题同步 |

直接依赖新增 Radix Dialog 1.3.8、Dropdown Menu 2.3.3 和 Tiptap 3.32.2 的七个包。lucide-react 从 1.63.0 更新至 1.97.0。旧 UI 包、Base UI、过期 peer 处理及安装例外退出 Web 和根锁文件。业务接口在 16 组同路径浏览器对照中保持一致。完整[双构建、体积和回退记录](./stage-6-biji.md)对应 One `d0ad7e8`，生产站点未切换。

## 阶段 6 联合复验基准

[阶段 6 复验](./stage-6-acceptance.md#preview7-整体复验)使用 One `554977a`，Douban `8570ab9` 与 Biji `46bb978` 都锁定 `a835ab5` 的 `0.1.0-preview.7`。23 个成品及索引与当时的 `554977a` 构建一致，两个应用合计用到 16 个成品、53 个去重文件，复装后无变化。两套 Biji 生产路径分别验收，共用同一组组件。

| 应用 | 生效的锁文件 | SHA-256 |
| --- | --- | --- |
| Douban | `frontend/web/pnpm-lock.yaml` | `1f2d56404b87d21dcefde79aed8d35e3c6e7bd15d41af794b3006ffe150b9925` |
| Biji | `pnpm-lock.yaml` | `2122d12b2e466879652fe85017f23ea84c2be4af0290f8059aea4860ec432dbd` |

### 首次验收的快照对照

首次验收使用 One `3b9173f` 和两条本地 `migration/one-stage6` 分支。[整体验收记录](./stage-6-acceptance.md)区分交接版本与临时升级结果。以下快照均为本地演练版本，换机时用对应提交重建。

| 应用交接点 | 已安装来源 | 对照 `3b9173f` 的 `0.1.0-preview.6` |
| --- | --- | --- |
| Douban `aca3274` | `5c6bac5` · `0.1.0-preview.3` | 38 个文件中 8 个 TSX 有更新。临时复装后 lint 警告从 11 降为 0，JS gzip 增加 458 字节，CSS 与锁文件不变 |
| Biji `3e6efc1` | `d0ad7e8` · `0.1.0-preview.5` | 47 个文件及根锁文件无变化。普通版和 WDF 版继续使用同一套组件 |

两端均保留原有锁文件及整仓回退点。Biji 备份所需的前置提交 `c829820` 早于实际回退点 `d262f61`。

## Douban 升级基准

[升级验收](./stage-6.md#douban-升级到-preview7)对应应用 `8570ab9` 和 One `a835ab5` 的本地快照 `0.1.0-preview.7`。相对 `aca3274` 更新 8 个 TSX 文件，CSS、业务调用、清单与锁文件不变。Oxlint 警告从 11 降至 0，JS gzip 增加 421 字节。`preview.6` 仅用于对照，最终版包含无过渡关闭抽屉时的回焦修复。

## Biji 升级基准

[升级验收](./stage-6-biji.md#biji-升级到-preview7)对应应用 `46bb978` 和 One `a835ab5` 的 `0.1.0-preview.7`。与 `3e6efc1` 的 `preview.5` 比较，12 个入口的 47 个文件仅 `button.tsx` 变化。普通版和 WDF 版共用该文件，均恢复抽屉关闭后的焦点。CSS、业务调用、配置和依赖不变，根锁文件摘要见[联合复验基准](#阶段-6-联合复验基准)。撤回本次升级使用 `3e6efc1`，完全回退使用 `d262f61`。

## 阶段 7.4 应用交付基准

2027-01-02 从应用的干净副本读取完整的 `frontend/web/src/components/weimo/`。按 [7.3 归档](./stage-7-candidate.md)各条目的 `target` 去重，对照实际文件字节和[阶段 6 锁文件](#阶段-6-联合复验基准)摘要。两款应用合计 53 个不同文件，全部匹配 `0.1.0-preview.7`，两份锁文件未变。两版 Biji 共用一套安装文件。

| 应用与提交 | 与原归档匹配 | 同路径对照 `preview.8` 发生变化的文件 |
| --- | ---: | --- |
| Douban `8570ab9` | 38 / 38 | `card.module.css`、`heatmap.module.css`、`stats.module.css` |
| Biji `46bb978` | 47 / 47 | 上述三份样式和 `menu.tsx` |

保留 `preview.7` 的应用交付基准。后续采用新版时，对照[差异说明](#阶段-72-的有意差异)复核浅深色对比度，Biji 还要回归嵌套菜单连续 Esc 及焦点恢复。对共享文件先检查本地改动，更新后重跑引用方、浏览器对照和生产构建。应用版本与 One 站点推荐版本分别记录，见[发布决策](./stage-7-decision.md)。
