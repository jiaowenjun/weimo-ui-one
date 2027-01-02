# weimo-ui-one

选择一个组件，用 shadcn 把它的源码、样式和必要依赖装进自己的 React 项目。安装后可直接修改源码，无需安装 Weimo 整库。

**仅通过 shadcn Registry 按需分发。** [正式文档站](https://weimo.ink/one/)支持独立安装 `button`、`tree`、`breadcrumb`、`slider`、`switch`、`toolbar`、`menu`、`dialog`、`card`、`glass-label`、`animated-number`、`notice`、`sidebar`、`site-shell`、`mini-site`、`heatmap`、`stats`、`image-viewer`、`image-uploader`、`image-cutout`、`document-view`、`document-card` 和 `composer`。文字、图标和可移除胶囊共用 `button` 入口。

**当前版本为 `0.1.0`。** [接入指南](https://weimo.ink/one/guide/) · [版本索引](https://weimo.ink/one/r/0.1.0/registry.json) · [发布与回退](./docs/registry-release.md)

目标环境为 React 19、TypeScript 和 Vite 客户端应用，可使用 CSS Modules。已有 shadcn 项目可保留自己的组件、主题和底层预设。无 Tailwind 的项目也可接入，需先配置路径别名和 `components.json`。见[安装配置与升级](./docs/registry-delivery.md)。

**继续开发**　从[开发进度与 Mac 换机指南](./docs/progress.md)开始。阶段 0–3、[阶段 4 控件、弹层、展示与布局](./docs/stage-4.md)和[阶段 5 业务组件](./docs/stage-5.md)已通过本地验收。[阶段 6 整体复验](./docs/stage-6-acceptance.md#preview7-整体复验)已通过，覆盖 [Douban Web](./docs/stage-6.md) 和 [Biji 普通版、WDF 版](./docs/stage-6-biji.md) 的 `preview.7` 升级、交互与回退。[阶段 7 发布决策](./docs/stage-7-decision.md)已完成。两款应用的 main 均已合入 One 0.1.0，已上线 [Douban Web](https://weimo.ink/douban/) 和 [Biji WDF 测试站](https://weimo.ink/biji-wdf/)。Biji 旧站未切换。这两个应用保留 `preview.7` 作为[线上回退基准](./docs/app-upgrade-0.1.0.md#上线与恢复)。[Home](https://weimo.ink/) 也已使用正式版 `mini-site`，独立发布与回退见[阶段 8.2](./docs/stage-8-home.md#上线与回退)。

## 品牌主题

[打开交互预览](./docs/theme-preview.html) · [样式系统与换肤指南](./docs/style-system.md)

橙蓝组合用橙色强调主操作，蓝色标记菜单高亮和键盘焦点。标签树选中行沿用原站的中性底色。可以切换单色橙、单色蓝，或自定义两种颜色。整站可在 `html` 上设 `data-wm-brand="orange-blue"` 和 `data-wm-mode="auto"` 跟随系统明暗变化。局部换肤时将弹层挂在同一个品牌区域。

[![橙蓝品牌主题预览](./docs/theme-preview.png)](./docs/theme-preview.html)

## 使用文档站

每个组件页都有三个可展开的区域。

1. 「按需安装」提供当前地址的完整命令、文件数和直接依赖。遇到已有同名文件时先在命令末尾加 `--dry-run` 核对改动。
2. 「使用示例」按 `aliases.components` 填写组件目录，可直接复制为 `App.tsx`。示例默认导出，已安装的组件仍用具名导入。树与面包屑的「路径联动」需同时安装两个入口。
3. 「API」列出组件及类型的公开名称、必填属性、默认值、事件与受控方式。下文的源码链接保留仓库内相对路径，实际接入优先使用文档站生成的代码。

## 安装按钮

在已初始化 shadcn 的 React 项目中运行以下命令。也可从[按钮页](https://weimo.ink/one/components/button/)复制。首次安装或升级时可先加 `--dry-run` 核对改动。

```sh
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/button.json
```

按默认目录安装后，应用可直接导入按钮。

```tsx
import { Button } from "@/components/weimo/button"

export function SaveNote({ save }: { save: () => void }) {
  return <Button variant="solid" onClick={save}>保存笔记</Button>
}
```

默认文字按钮使用中性描边。品牌主操作用 `variant="solid"`，图标和胶囊分别用 `shape="icon"` 和 `shape="pill"`。详见[按钮样式与交互对照](./docs/style-system.md#按钮与-weimo-ui-core-的对照)。

单装写入 `button.tsx`、`button.module.css`、`_internal/glass.ts` 和 `_internal/theme.css`，没有新增运行依赖。使用自定义目录时，把示例中的 `@/components` 改成项目的 `aliases.components`。同一页还提供[图标](./site/examples/star.tsx)和[可移除胶囊](./site/examples/tag.tsx)示例，完整选项见[按钮契约](./docs/source-architecture.md#2-button-的用户边界)。

## 安装标签导航

浏览与筛选多级标签选 `tree`。仅展示当前路径并返回上级选 `breadcrumb`。下面两条命令可以单独运行。

```sh
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/tree.json
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/breadcrumb.json
```

```tsx
import { TagTree } from "@/components/weimo/tree"

export function Categories() {
  return (
    <TagTree
      label="笔记分类"
      nodes={[{ tag: "阅读", children: [{ tag: "阅读/日记", itemCount: 0 }] }]}
      defaultSelectedTag="阅读/日记"
    />
  )
}
```

`tree` 写入 5 个文件，`breadcrumb` 写入 3 个文件。两者使用相同的主题文件和 Radix 下拉菜单依赖。单装树且不提供操作时，浏览器不请求菜单脚本。示例包括[分类筛选](./site/examples/facets.tsx)、[笔记管理](./site/examples/notes.tsx)、[返回上级](./site/examples/path.tsx)和[两项联动](./site/examples/linked.tsx)。

在标签树或标签面包屑页，依次选择「日记」「晨间」，再点击上方面包屑中的「写作」，可以查看路径与选中项如何同步。展开页面底部的「使用示例」即可切换示例、调整组件目录和复制代码。

## 安装滑块、开关和浮动工具栏

按需选择一条命令安装。

```sh
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/slider.json
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/switch.json
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/toolbar.json
```

- [Slider](./site/examples/slider.tsx) 用 `value` 和 `onValueChange` 控制数值，`step` 从 `min` 起算。
- [Switch](./site/examples/switch.tsx) 用 `checked` 和 `onCheckedChange` 控制开关，可配[表单](./site/examples/switch-form.tsx)和状态文案。
- [Toolbar](./site/examples/toolbar.tsx) 可直接放入原生按钮和链接。方向键在可用操作间切换，空间不足时横向滚动。若要复现[磨砂预览](./site/ToolbarPage.tsx)，另装 `button` 和 `glass-label`。

三者均无新增运行依赖。单装各写入 3 个文件，合装共 7 个文件，共用一份主题。升级前先[逐文件核对本地修改](./docs/registry-delivery.md)。

## 安装操作菜单

```sh
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/menu.json
```

[Menu](./site/examples/menu.tsx) 接收 `ariaLabel` 和 `items`。命令、链接、分组、复选、单选和子菜单都用数据描述。自带更多操作按钮，也能用 `trigger` 传入现有按钮。独立安装使用 `@radix-ui/react-dropdown-menu`，已装树或面包屑的项目可以复用相同版本。

## 安装操作对话框

```sh
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/dialog.json
```

[Dialog](./site/examples/dialog.tsx) 通过 `title` 命名，`trigger` 接收按钮。传入 `onSubmit` 时自带表单和保存按钮，处理函数接收 `FormData`。保存成功后请求关闭，抛出错误或 Promise 拒绝时显示 `errorMessage` 并保留输入。只依赖 `@radix-ui/react-dialog` 和宿主的 React 环境。两种弹层均可指定同一局部主题下的 `portalContainer`。

## 安装展示组件

每行可独立执行，按需选择下表中的入口。

```sh
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/card.json
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/glass-label.json
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/animated-number.json
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/notice.json
```

| 入口 | 用法 |
| --- | --- |
| [`card`](./site/examples/card.tsx) | 标题、操作、附加信息和底栏均可省略，支持受控折叠。 |
| [`glass-label`](./site/examples/glass-label.tsx) | 按底图切换前景，sm 用于工具栏，lg 用于页面标题。 |
| [`animated-number`](./site/examples/animated-number.tsx) | 实时更新、中断续滚、负数与小数格式。 |
| [`notice`](./site/examples/notice.tsx) | 短消息定时收起、进度确认与常驻错误。 |

## 安装侧边栏

```sh
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/sidebar.json
```

从 `@/components/weimo/sidebar` 导入 `Sidebar`。视口宽度达到 700px 时，侧栏固定在左侧，正文需自行留出 290px 的栏宽及间距。窄屏下用 `open` 控制抽屉，在 `onClose` 中决定是否收起。选择 `drawerOnly` 可以在所有宽度使用抽屉，见[笔记目录示例](./site/examples/sidebar.tsx)。

```tsx
import { useRef, useState } from "react"
import { Sidebar } from "@/components/weimo/sidebar"

export function NotesNavigation() {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button type="button" ref={trigger} aria-haspopup="dialog" aria-expanded={open}
        onClick={() => setOpen(true)}>打开目录</button>
      <Sidebar ariaLabel="笔记目录" open={open} onClose={() => setOpen(false)}
        drawerOnly showCloseButton returnFocusRef={trigger}>
        <nav aria-label="笔记导航" style={{ padding: 20 }}>
          <a href="#notes" onClick={() => setOpen(false)}>全部笔记</a>
        </nav>
      </Sidebar>
    </>
  )
}
```

`drawerAction` 可替换内置关闭按钮。抽屉中使用 One 菜单时，通过 `portalRef` 取得挂载节点并交给 `Menu` 的 `portalContainer`，让菜单与焦点留在抽屉内。详见[布局与嵌套示例](./docs/source-architecture.md#8-侧边栏)。

## 安装页面布局和统计组件

每行是一条独立命令，选择所需的入口。

```sh
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/site-shell.json
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/mini-site.json
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/heatmap.json
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/stats.json
```

- [SiteShell](./site/examples/site-shell.tsx) 用于带导航的页面。通过 `activeItemId` 控制当前页，或用 `sidebar` 自定义整块侧栏。切换到抽屉时保留正文状态。
- [MiniSite](./site/examples/mini-site.tsx) 用于全宽单页。只传 `siteName` 和正文即可，标题区可选。两种布局默认管理页面标题，主题只作用于当前页面容器。
- [Heatmap](./site/examples/heatmap.tsx) 接收 `{ date, count }` 数组。日期按本地 `YYYY-MM-DD` 表示，用 `onDateSelect` 更新 `activeDate`。
- [Stats](./site/examples/stats.tsx) 接收 `{ key, value, label, format }` 数组。数字更新时滚动，缺失值显示为「—」。无需另装滚动数字。

示例里的相对引用按实际安装目录替换，例如 `import { Stats } from "@/components/weimo/stats"`。查看[实装范围和原版对照](./docs/stage-5.md)。

## 安装图片组件

```sh
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/image-viewer.json
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/image-uploader.json
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/image-cutout.json
```

[ImageViewer](./site/examples/image-viewer.tsx) 输入 `src` 和 `alt`，双击或按 Enter 查看原图。提供 `imageWidth`、`imageHeight` 可提前留出位置。使用 `displayMode` 和 `onDisplayModeChange` 在页面内切换三种模式。错误时可原地址重试，也可通过 `onRetry` 更新图片地址。

[ImageUploader](./site/examples/image-uploader.tsx) 支持选择、拖放和粘贴。传入 `upload(file, signal)` 执行提交，成功时调用 `onUploaded(file, result)`。取消会中止信号并保留文件。调用方应把信号传给实际请求。可以用 `file`、`onFileChange` 受控管理文件。提供 `onActionsChange` 时由应用接管操作栏。示例使用本地计时器模拟提交。

[ImageCutout](./site/examples/image-cutout.tsx) 适合白底线稿等近似纯色背景的图片。传入 `src` 和 `alt`，组件从四角估算底色，随 One 明暗主题切换透明 PNG。可调节容差 `tolerance`（默认 18）与浅色图羽化宽度 `feather`（默认 42）。远程地址需允许跨域读取。通过 `onStateChange` 获取处理状态，结果需要长期保存时请使用 `asset.blob`，组件卸载后对象 URL 会失效。

## 安装文档组件

```sh
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/document-view.json
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/document-card.json
npx shadcn@4.24.1 add https://weimo.ink/one/r/0.1.0/composer.json
```

[DocumentView](./site/examples/document-view.tsx) 用 `content` 接收 WDF 文档。只读场景仅安装此项，格式无效时通过 `onInvalidDocument` 获取诊断。

[DocumentCard](./site/examples/document-card.tsx) 用 `defaultValue` 提供初始内容，或用 `value` 和 `onChange` 管理已确认文档。需要持久化时，传入返回 Promise 的 `save(document, signal)`。点击对勾或按 Cmd/Ctrl+S 后，组件等保存成功再调用 `onChange` 并收起。拒绝时保留编辑器与草稿。未传 `save` 时，对勾直接确认，快捷键只触发原有的 `onSave` 通知。Esc 放弃本次编辑。

使用 [Composer](./site/examples/composer.tsx) 时，给每张新卡分配稳定的 `clientId`。默认展开但不抢键盘焦点。传入 `onSave(document, signal)`，返回请求的 Promise。成功后卡片原地显示保存结果，失败时保留输入。取消新建或仅提交一个空白段落会收起卡片。要自行控制退场，在 `onCancel` 中将 `isClosing` 设为真，收到 `onExitAnimationEnd` 再移除。创建下一条时使用新的 `clientId`。站内示例只保存在内存中。

## 本地预览与验收

上面的命令安装固定正式版。验收本地修改时，启动本地预览并从本地页面复制命令，例如 `npx shadcn@4.24.1 add http://127.0.0.1:4173/r/button.json`。本地路径不带版本号。

在本仓库使用 Node.js 24.14 及以上版本、npm 和 pnpm 12.26.0。以下命令用于维护文档站和 Registry。组件使用者无需克隆仓库。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开终端显示的本地地址会进入 `/components/button/`。文档站采用与 `weimo-ui-core` 一致的侧栏、折叠安装区和交互预览卡，独立构建，无需旧仓库。`pnpm dev` 启动时会构建 Registry，修改交付源码后用 `pnpm build:registry` 刷新安装文件。要查看生产构建，先运行 `pnpm build`，再运行 `pnpm preview`。`/r/registry.json` 列出当前可安装项。

```sh
pnpm exec playwright install chromium firefox webkit
pnpm check
```

`pnpm test` 执行类型检查、生产构建、清单与产物比对、浏览器测试，以及无 Tailwind 的 Vite 应用实装。`pnpm check` 还会检查格式，并通过官方 CLI 初始化 Base UI 和 Radix 两种预设再实装。独立应用均建在仓库外的临时目录中，实装需要访问 npm，预设初始化还需要访问 shadcn 官方服务。测试组件只在临时目录生成。

`pnpm check` 还会执行跨版本升级、[版本化预览与回退](./docs/registry-delivery.md#6-版本快照与首次发布演练)以及 `pnpm test:migration`。`pnpm test:examples` 逐页将 30 份示例用法复制到独立宿主，严格检查、构建并用 Chromium 和 WebKit 挂载。单独运行示例或迁移测试前先执行 `pnpm build`。测试读取审核过的旧版截图和事件，滑块从正式 Registry 在仓库外试装。原仓库仅用于主动复采。

完整验收包含 `pnpm test:compat`。单独复验时运行 `pnpm build && pnpm test:compat`。测试使用三个浏览器引擎验证页面缩放、窄屏、键盘、触摸与显示偏好，在 Chromium 和 Firefox 上运行 axe，并通过两个本机 HTTP 服务验证图片跨域与上传。[使用环境记录](./docs/stage-7-environments.md)另列真机、读屏和系统中文输入的人工验收范围。

## 项目文档

- [阶段 7 发布准备](./docs/stage-7.md)记录逐项 API、安装与可运行示例复审、[兼容性和辅助功能](./docs/stage-7-environments.md)、[本机候选验收](./docs/stage-7-candidate.md)及[发布范围和回退路径](./docs/stage-7-decision.md)。
- [迁移基准](./docs/migration-baseline.md)记录旧版调用、输入、差异与复采方法。
- [组件清单](./docs/component-inventory.md)列出 0.1.0 正式发布的 23 个成品与验收场景。
- [分步实施计划](./docs/implementation-plan.md)列出首批工作、后续顺序与发布条件。
- [技术选型与实测](./docs/technology-decision.md)记录原语取舍、三类宿主实装和菜单加载成本。
- [源码架构与接口](./docs/source-architecture.md)说明依赖方向、按钮及标签树行为。
- [样式系统](./docs/style-system.md)说明橙蓝、单色、自定义品牌与弹层继承。
- [按需安装与发布](./docs/registry-delivery.md)提供配置、条目清单、安装验收和升级步骤。
- [调研报告](./docs/component-library-research.md)对比 shadcn/ui、coss ui 和 Dice UI 的实践，附[复验说明](./docs/research/README.md)。
