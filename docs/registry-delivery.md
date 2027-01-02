# 用 shadcn 安装与升级

[正式文档站](https://weimo.ink/one/)提供[按钮](../README.md#安装按钮)、[标签导航](../README.md#安装标签导航)、[滑块、开关、浮动工具栏](../README.md#安装滑块开关和浮动工具栏)、[菜单](../README.md#安装操作菜单)、[对话框](../README.md#安装操作对话框)、[展示组件](../README.md#安装展示组件)、[侧边栏](../README.md#安装侧边栏)、[页面布局和统计](../README.md#安装页面布局和统计组件)、[图片](../README.md#安装图片组件)与[文档读写](../README.md#安装文档组件)。在对应组件页展开「按需安装」即可复制完整的条目 URL 命令，无需配置命名空间。[正式索引](https://weimo.ink/one/r/0.1.0/registry.json)固定在 `0.1.0`。使用命名空间时按下文配置版本化地址。

## 1. 用户只选成品

一次配置来源，之后按需添加。以下以标签树为例。无需先装 Weimo 基础包、主题、行、菜单或工具函数。

```sh
npx shadcn@4.24.1 add @weimo/tree
```

```tsx
import { TagTree } from "@/components/weimo/tree"

export function Filter() {
  return <TagTree label="标签" nodes={[{ tag: "读书", itemCount: 0 }]} />
}
```

**已有 shadcn 项目**只在 `components.json` 的 `registries` 中增加 `"@weimo": "https://weimo.ink/one/r/0.1.0/{name}.json"`，保留其他来源、样式、别名和现有组件。若别名冲突，换一个本地命名空间并同步命令。站点提供完整、固定版本的地址供复制。品牌切换和宿主的 Base UI / Radix 风格都不改变下载地址。[命名空间规则](https://ui.shadcn.com/docs/registry/namespace)

**没有 Tailwind 的 Vite 项目**需要 React 19、TypeScript、CSS Modules、可解析的路径别名和一个现有 CSS 入口。可手工建立以下 `components.json`。`style` 和 `tailwind` 供 CLI 读取配置，Weimo 源码不依赖 Tailwind 插件、`cn` 或预先生成的 `ui/button.tsx`。有些入口会由 CLI 安装 `lucide-react` 等直接依赖，具体版本见组件页。任意示例地址均需替换后才能使用。[配置字段](https://ui.shadcn.com/docs/components-json)

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "base-nova",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "src/index.css",
    "baseColor": "neutral",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils"
  },
  "registries": {
    "@weimo": "https://weimo.ink/one/r/0.1.0/{name}.json"
  }
}
```

使用此示例时，根 `tsconfig.json` 的 `compilerOptions.paths` 含 `"@/*": ["./src/*"]`。采用项目引用时，也让应用的 TS 配置和 Vite 指向相同的 `src`。不覆盖已有配置。已有自定义别名如 `@/parts` 可以保留，安装后从 `@/parts/weimo/tree` 导入。无别名项目先完成路径配置，单写 `"./src/components"` 在本次 CLI 验证中解析失败。

组件页默认展示 `@/components/weimo/<安装名>`。在「使用示例」中输入项目实际的 `aliases.components` 即可同步所有导入路径，留空恢复默认值。示例是可直接运行的 `App.tsx`，默认导出示例函数。安装到项目的成品继续使用具名导出。可在同页「API」区核对当前入口的公开类型与调用方式。

### 安装前核对位置

```sh
npx shadcn@4.24.1 add @weimo/button --dry-run
```

- 预期目录是实际组件目录下的 `weimo/`。如预演直接显示 `@/components/…`，先检查根 TS 配置。我们在只有 `tsconfig.app.json` 定义别名的分拆配置里复现了磁盘上真的出现 `@` 目录。
- 自定义目录请修改 `aliases.components`。不要对多文件条目使用 `--path`。在 CLI 4.24.1 中，预演显示常规路径，真实安装却把 `_internal/theme.css` 移到了指定目录根部，相对导入因此失效。[文件路径处理源码](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/packages/registry/src/resolve-file-path.ts#L17-L49)
- CLI 提示与已有文件冲突时，先查看差异。即使返回成功，也要确认页面实际导入了 Weimo 文件。安装中止后先查看工作区和锁文件，已写入的部分文件可能保留。[调研实验 B](./component-library-research.md)

## 2. 一个公开名称包含哪些内容

`registry.json` 是唯一正式清单。直接维护官方 [Registry 格式](https://ui.shadcn.com/docs/registry/registry-json)，不额外维护依赖映射表或自研安装器。站点列表、搜索和安装命令从**通过校验的正式清单**生成。候选在隔离预览中试装，未验收的名称不能出现在生产索引、详情页或静态目录。

| 安装项 | 写入 `@components/weimo/` 下的文件 | 宿主新增直接运行依赖 |
| --- | --- | --- |
| `button` | `button.tsx`、`button.module.css`、`_internal/glass.ts`、`_internal/theme.css` | 无 |
| `tree` | `tree.tsx`、`tree.module.css`、`_internal/tree-state.ts`、`_internal/tag-actions.tsx`、`_internal/theme.css` | `@radix-ui/react-dropdown-menu` |
| `breadcrumb` | `breadcrumb.tsx`、`breadcrumb.module.css`、`_internal/theme.css` | `@radix-ui/react-dropdown-menu` |
| `slider`、`switch`、`toolbar` 中任一项 | 与安装名同名的 `.tsx`、`.module.css` 和 `_internal/theme.css` | 无 |
| `slider`、`switch`、`toolbar` 合装 | 三个入口、三个 CSS Module、一份共享主题，共 7 份 | 无 |
| `menu` | `menu.tsx`、`menu.module.css`、`_internal/theme.css` | `@radix-ui/react-dropdown-menu` |
| `dialog` | `dialog.tsx`、`dialog.module.css`、`_internal/theme.css` | `@radix-ui/react-dialog` |
| `menu` 与 `dialog` 合装 | 两个入口、两个 CSS Module、一份共享主题，共 5 份 | 两个 Radix 分包 |
| `card`、`animated-number` 中任一项 | 入口、CSS Module 与共享主题，共 3 份 | 无 |
| `glass-label`、`notice` 中任一项 | 入口、CSS Module、`_internal/glass.ts`、`_internal/glass.module.css` 和共享主题，共 5 份 | 无 |
| `sidebar` | `sidebar.tsx`、`sidebar.module.css`、`_internal/theme.css`，共 3 份 | 无 |
| `site-shell` | 入口与样式、共享站点逻辑与样式、完整的 sidebar、button 和 glass-label，去重共 13 份 | `lucide-react` |
| `mini-site` | 入口与样式、共享站点逻辑与样式、完整的 button，共 8 份 | `lucide-react` |
| `heatmap` | 入口与样式、私有日期模型、共享主题，共 4 份 | 无 |
| `stats` | 入口与样式、完整的 animated-number，共 5 份 | 无 |
| 四个业务组件合装 | 共 22 份，首组完成时 17 项合装共 42 份 | 本组仅 `lucide-react` |
| `image-viewer` | 完整的 dialog、menu、button 与查看器源码和样式，共 10 份 | 两个 Radix 分包和 `lucide-react` |
| `image-uploader` | 完整的 image-viewer、上传器、样式和文件处理逻辑，共 13 份 | 与 `image-viewer` 相同 |
| `image-cutout` | 去底色组件、样式、处理算法、缓存和主题，共 5 份 | 无 |
| `document-view` | 只读渲染、私有排版与主题，共 3 份 | `weimo-wdf@0.1.0` |
| `document-card` | 完整只读入口、按钮、编辑会话、变形与视口逻辑，共 15 份 | WDF、Tiptap 和图标 |
| `composer` | 完整读写卡片和新建占位、进退样式，共 17 份 | 与 `document-card` 相同 |
| 四个展示组件合装 | 四个入口、四个 CSS Module、共享主题、私有底图采样和磨砂材质，共 11 份 | 无 |
| `button` 与 `tree` 合装 | 两个入口、两个 CSS Module、两个树私有文件、一份磨砂采样、一份共享主题，共 8 份 | 同单装 `tree` |

从展示组的磨砂标签开始，按钮的采样逻辑从 `button.tsx` 移入 `_internal/glass.ts`。标签与通知共用采样及磨砂材质。旧版按钮可继续与新版标签混装。升级按钮时请将入口与采样文件一起核对，避免只替换 TSX 后缺少导入。

静态站点一项一份 JSON，各自包含所需文件的完整内容。主题会出现在多个下载响应中，宿主磁盘上只有一个目标路径。分开统计下载字节、落盘文件、npm 依赖和浏览器实际请求。`tree` 的纯导航用法也会安装菜单包，首屏是否请求由构建产物和用法决定。

### 发布端条目样例

以下片段保留试验时的结构与版本，完整文件与依赖以 [0.1.0 的 tree 条目](https://weimo.ink/one/r/0.1.0/tree.json)为准。实现使用相对导入，安装目标保留目录层级。[条目与目标路径](https://ui.shadcn.com/docs/registry/registry-item-json)

```json
{
  "name": "tree",
  "type": "registry:component",
  "dependencies": ["@radix-ui/react-dropdown-menu@2.3.3"],
  "files": [
    { "path": "registry/weimo/tree.tsx", "type": "registry:component", "target": "@components/weimo/tree.tsx" },
    { "path": "registry/weimo/tree.module.css", "type": "registry:file", "target": "@components/weimo/tree.module.css" },
    { "path": "registry/weimo/_internal/tree-state.ts", "type": "registry:file", "target": "@components/weimo/_internal/tree-state.ts" },
    { "path": "registry/weimo/_internal/tag-actions.tsx", "type": "registry:file", "target": "@components/weimo/_internal/tag-actions.tsx" },
    { "path": "registry/weimo/_internal/theme.css", "type": "registry:file", "target": "@components/weimo/_internal/theme.css" }
  ]
}
```

- `dependencies` 只声明该入口实际引用的外部包。React 与 React DOM 由宿主提供。开发工具留在开发工程。分包按包名检查，`@radix-ui/react-dropdown-menu` 不能被未声明的间接依赖代替。
- 首批不使用 `registryDependencies`。私有文件直接列入 `files`，不建立 `registry:internal` 条目。即使搜索不显示内部类型，存在单项 JSON 就可能被单独获取。这里的私有表示没有独立安装名和稳定导出，用户仍可阅读、修改复制到本地的文件。
- `@components` 跟随宿主的 `aliases.components`。条目不写到 `@ui`、宿主 `lib/utils` 或全局样式文件。首批不提供 `css`、`cssVars`、环境变量或构建配置修改。每个相同目标必须来自相同源文件且内容一致。

## 3. 从清单到可回退的发布

| 顺序 | 操作 | 失败条件 |
| --- | --- | --- |
| 1 · 审核源码 | 从每个公开入口遍历静态引用、类型引用、字面量 `import()`、CSS 导入与本地资源。与 `files` 及依赖列表双向比较 | 缺件、多件、越界、循环、不可分析的动态路径、开发别名、未声明外部依赖、主入口泄漏内部类型 |
| 2 · 构建候选 | 用工程锁文件中的 CLI，在**新建的空目录**执行 `pnpm exec shadcn build --output <暂存目录>`。只传递这个目录给下一步 | 不能复用上次目录。删掉条目再原地构建会留下旧 JSON |
| 3 · 核对产物 | 递归枚举暂存目录。除了 `registry.json`，文件集合必须精确等于每个正式名称加 `.json`。比较索引、单项名称、目标、依赖、内容和站点公开列表 | 多出或缺失任何文件、名称重叠、大小写冲突、目标超出 `weimo/`、同路径内容不同 |
| 4 · 消费者验收 | 仅通过本地 HTTP 服务提供候选目录。仓库外的临时应用使用官方 CLI 实装，运行下表检查 | 不能从开发仓库、工作区提升的依赖或测试别名取得任何组件文件 |
| 5 · 发布 | 将同一份已验收产物和文档发布到不可变版本路径。再次用部署地址安装，核对内容后才更新站点推荐版本 | 未知、私有和已撤销名称在该版本路径均应返回 404。检查缓存与站点回退规则，不能返回 HTML 成功页 |

本地执行 `pnpm build:registry` 时，[构建脚本](../scripts/build-registry.ts)先校验源码清单和依赖，用锁定的官方 CLI 在新目录构建，逐项核对文件列表和内容，通过后替换 `dist/r/`。`pnpm check:registry` 单独复核已有产物，不重建。`pnpm build` 同时构建站点。`pnpm preview` 用于本地验收，`/r/` 对应当次构建，版本快照使用不可变版本路径。

禁止把参考仓库、源目录、演示应用、测试文件或原始实验记录作为静态发布根目录。每次发布在构建记录中保留源码提交、CLI 版本、文件摘要、依赖版本和验证结果。

## 4. 安装验证矩阵

| 宿主或变更 | 必须证明的结果 |
| --- | --- |
| 精简 Vite 应用 | 无 Tailwind、无工具函数，空全局 CSS。默认与自定义别名分别安装，单项均能独立编译、打包并挂载 |
| 已初始化的 shadcn 应用 | Base UI 与 Radix 两种预设各保留同名 `ui/button.tsx`。安装前后核对原文件、全局 CSS、`components.json`、TS 与 Vite 配置的摘要。页面显式导入并操作 Weimo 入口 |
| 组件文档 | 对照实际导出及组件自有属性、README 命令、写入文件数和直接依赖。用 `pnpm test:examples` 原样编译页面示例并在双浏览器挂载 |
| 使用环境 | 构建后运行 `pnpm test:compat`。检查三引擎回流、键盘、触摸与减少动态效果，Chromium 强制颜色，Chromium 与 Firefox 的 axe 结果。实装验证跨域图片和上传。读屏、移动真机与中文输入的范围另见[环境记录](./stage-7-environments.md) |
| `button` 和 `tree` 组合 | 同次安装、两个方向依次安装、重复安装。核对 8 个目标、共享主题摘要、CSS 构建结果、实际新增 npm 包和页面交互，不依赖某个命令的退出码 |
| 升级与冲突 | 上一版按钮配新版树、上一版树配新版按钮。修改本地主题及入口后预演差异，检查原文件未变。冲突需人工合并，不能把保留的旧文件记成新版通过 |
| 删除与拒绝 | 删除模拟条目再发布。旧的测试 URL、`row`、`tag-actions`、`tree-state`、`theme` 和未验收名称均不能从新版本安装。归档版本独立验证 |

### 已安装 Core 源码的宿主

先保存应用内改动，检查既有的 `aliases.components`、导入路径及 CSS 覆盖。Core 与 One 的 `@weimo/slider` 会同时指向 `weimo/slider.tsx`。即使使用不同的来源地址，目标仍会冲突。先用 `--dry-run` 和 `--diff` 在独立副本预演。拒绝覆盖后可能同时存在旧入口和新样式，命令及构建都可能成功。

验收同时检查入口摘要、样式导入、宿主既有文件、实际挂载与操作结果。手改文件单独审核合并并保留差异记录。只有最后一个调用方迁完才能清理旧的共享文件、主题和 peer 依赖。试验用的旧条目与候选必须在独立目录和服务中运行。只有通过验收的版本才提供对应的 `slider.json`。

## 5. 用户升级与项目回退

应用把安装结果纳入自己的版本管理。更新前在独立分支保存改动，查看发布说明，将 `@weimo` 指向目标版本，在同一分支对受影响的所有入口检查差异。

```sh
npx shadcn@4.24.1 add @weimo/button @weimo/tree --diff
```

**超过五个文件时**，shadcn 4.24.1 的 `--diff` 默认只展示前五个。三个控件的组合预演有七个文件，实测第六个 `toolbar.tsx` 的本地修改不会出现在摘要里。再加菜单和对话框一共十一份文件。阶段 4 十个入口合装共 23 份文件，连同阶段 2 三个入口共 31 份。先列出文件，再按实际落盘路径补查未展示的文件。以下示例使用默认组件目录，别名不同请替换最后一项。该流程已在[升级回归](../tests/upgrade.test.ts)核对每个手改标记和预演前后的文件摘要。

```sh
npx shadcn@4.24.1 add @weimo/slider @weimo/switch @weimo/toolbar --dry-run
npx shadcn@4.24.1 add @weimo/slider @weimo/switch @weimo/toolbar --diff
npx shadcn@4.24.1 add @weimo/slider @weimo/switch @weimo/toolbar --diff src/components/weimo/toolbar.tsx
```

仅检查已使用的项。若没有本地改动，可按提示更新并运行宿主测试。已有定制则在临时工作副本试装后逐文件合并。不要默认强制覆盖。共享文件发生不兼容变更时，发布说明要列出受影响入口、成组升级步骤和迁移示例。删除旧文件前确认它不再被其他入口引用。

Registry 版本固定源码快照，宿主锁文件固定最终 npm 解析结果。本次清单写 `@2.3.3`，npm 在宿主清单保存为 `^2.3.3`，因此需要同时检查锁文件和实际构建。服务端回退只撤回新版本推荐、恢复上一份文档与安装地址。已复制的源码由宿主回退对应文件、来源配置和锁文件。

## 6. 版本快照与首次发布演练

在 One 根目录运行。归档放到仓库外，示例版本仅用于本地预览。

```sh
archive="$(mktemp -d)"
pnpm snapshot 0.1.0-preview.2 "$archive"
pnpm snapshot 0.1.0-preview.2 "$archive" --check
```

[快照构建](../scripts/snapshot.ts)为每个版本独占一个新目录，不覆盖既有版本。版本号使用三段数字，可加 `-preview.n`。构建复用日常 Registry 的源码与产物校验。版本目录内有两部分。

- `dist/` 只包含文档静态站与 `r/<版本>/`。站内完整命令和指南中的命名空间都使用这个固定版本。日常 `pnpm build` 继续使用无版本的本地 `/r/`。正式版本从清单的 homepage 读取部署路径，`0.1.0` 的 dist 挂载在 `/one/`，因此安装路径是 `/one/r/0.1.0/`。预览版本仍在站点根路径验证。
- `manifest.json` 在静态服务根目录之外，记录版本、干净工作区的 Git 提交、CLI 版本、锁文件 SHA-256、直接运行依赖和每一份静态文件的 SHA-256。无 Git 或有本地修改时 revision 为空，只作试验。校验模式按归档清单检查文件集合及内容，不重新构建。清单与验收结果应独立保管。

运行 `pnpm test:release` 会在临时目录完成两次候选构建、HTTP 实装、独立静态目录部署、从部署地址复装以及文档推荐回切。默认使用临时构造的兼容上一版，浅克隆也可执行。要复现[阶段 4 对照](./stage-4.md)，将阶段 3 末的清单、源码和文档站一起导出。只复查展示组件时，将下文的 `50cb37a` 换为 `92d843e`。只检查侧边栏时换为 `25e9502`，从 12 项切换到 13 项并回退。版本路径只提供各自清单列出的条目。旧版没有的组件应返回 404。

```sh
previous="$(mktemp -d)"
git archive 50cb37a site registry registry.json | tar -xf - -C "$previous"
WEIMO_PREVIOUS="$previous" WEIMO_ARCHIVE="$(mktemp -d)" pnpm test:release
```

### 对已冻结版本复验

[本机候选验收](./stage-7-candidate.md#复验方式)从已确认的版本目录和前版源码验证现有归档，无需重建快照。先在单版本预览中实装各入口，再单独登记版本路径并复装，之后才切换文档。隔离站使用 127.0.0.1 的 4178 端口。临时预览与错误响应不缓存，版本化 JSON 独立缓存，文档按 ETag 重新验证。回退时恢复旧版文档与推荐地址，并保留已登记的两个版本。外部站点需另验真实的路由、缓存与安装地址。

### 运维顺序

1. 从干净提交用冻结锁文件构建，完成全量检查，记录候选版本和清单。预览站只暴露这一版 dist。下载每个条目并实装，在宿主检查源码、依赖、构建和操作。未通过时保留预览记录，另建版本修正。
2. 正式部署需单独授权。只复制验收通过的 `r/<版本>/` 到同名新路径并比较 HTTP 响应摘要。未知名称直接返回 404，禁用 SPA 回落。版本 URL 可长期缓存，切换用的 HTML 要重新验证，临时候选与 404 不要长期缓存。检查目标站点和缓存服务实际响应。
3. 部署地址复装通过后，再把文档根目录指向这一版已验收站点。保留其他版本的 Registry 目录。站点链接、安装命令及指南必须一致。
4. 发现问题先把文档根目录和推荐地址一起切回上一份，刷新可变页面缓存。从旧 URL 再次试装和操作。保持已归档版本内容不变，宿主用上节的 Git 步骤单独回退。

[演练测试](../tests/release.test.ts)使用本地 HTTP 和浏览器缓存，未配置外部站点、域名或 CDN。实际发布前需复核部署端路由、缓存策略与辅助技术体验。[首版发布记录](./registry-release.md)保留 `preview.7` 作为本机回退基准。它没有外部安装 URL。

### 阶段 5 的组合安装

`shadcn add @weimo/site-shell` 会一起安装完整的侧边栏、按钮和磨砂标签。无需先运行其他安装命令。文件清单明确列出共用路径，适用于 URL 与命名空间两种写法。与已安装的成品合用时，先对清单中每个本地定制文件单独执行 `--diff 文件路径`。保留用户修改并手动合并。安装名仍只给成品，顶栏、导航实现和共享主题没有单独的 JSON。见[逐项实装](./stage-5.md)。

图片上传包含查看器、对话框、菜单、按钮和共用样式。去底色独立成项。三个入口共 17 个不同路径，除上述成品外没有文件读取、展示模式、像素处理或缓存的独立安装地址。查看器和上传器共享三个固定版本的直接依赖，去底色只使用浏览器 API。

文档阅读单装只写 3 个文件。需要编辑已有文档时安装 `document-card`，需要新建时安装 `composer`。新建条目包含前两项，三项合装共 17 个不同路径。七个 Tiptap 分包固定在 3.32.2，WDF 固定在 0.1.0，图标使用 lucide-react 1.97.0。内部会话、编辑器、视口和过渡模块没有安装入口。只读与编辑共用的排版位于 `_internal/document.module.css`，更新前应一起检查定制差异。
