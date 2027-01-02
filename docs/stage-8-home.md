# 阶段 8.2 · Home 隔离迁移

2027-01-02　**本机通过，未合入或上线。** [原站源码](https://github.com/jiaowenjun/weimo-home/tree/d67a34a)与远端 main 均为 `d67a34a`。开发工作树为同级 `../weimo-home-one-010`，本地分支 `migration/one-0.1.0` 在 `4e5043a`。Home 的版本号仍为 0.2.3。One、Douban、Biji 线上版本均未切换。

## 交付边界

| Home 提交 | 内容与单项验收 |
| --- | --- |
| `46009f9` | 配置 TS、Vite 和 CLI 别名。官方 shadcn 4.24.1 对[正式 mini-site 条目](https://weimo.ink/one/r/0.1.0/mini-site.json)预演并实装。8 个文件逐字节匹配。用 `@weimo/mini-site` 复装无改写，依赖清单与锁文件一致。 |
| `560c6f5` | 用公开 `MiniSite` 替换 Template。保留品牌、标题、两条导航及页脚。宿主同步 `html.dark`、系统偏好和图标。调整网址、页脚与箭头的颜色。双引擎对照通过。 |
| `b08f1cd` | GitHub 入口继续使用原生锚点。宿主 CSS 处理已知浅深底色、悬停、按压、焦点及模糊不可用时的实色底。移除旧 Core 和 Base UI。复核锁文件、运行依赖和生产页面。 |
| `4e5043a` | 更新 Home 的安装、开发与回退说明。独立克隆复验迁移版、原版、恢复版，最后用正式 URL 再次安装，Git 工作区无变化。 |

在恢复出的独立副本里临时定制 `mini-site.tsx`，执行 `npx shadcn@4.24.1 add @weimo/mini-site --diff src/components/weimo/mini-site.tsx`。预演准确显示新增行，文件内容保持不变。清除合成标记后工作区干净。

迁移仅依赖现有的 React 19.2.7、React DOM 19.2.7 和 lucide-react 1.97.0。CLI 把 lucide-react 声明从 `^1.54.0` 调整到 `^1.97.0`，实际版本不变。包清单和锁文件均无 `weimo-ui-core`、`weimo-ui-template`、`@base-ui/react`。应用只导入公开入口，交付的私有文件由组件内部引用。旧路径断言改为检查入口、固定地址、无旧依赖、主题联动和链接安全。4 个原测试文件全部保留。

## 与原版对照

[可重放脚本](../scripts/trials/home.ts)在 macOS 的 Chromium 159.0.8154.6 与 WebKit 27.2 上运行生产页面。每个引擎使用桌面和模拟触摸两个上下文。在 320、375、699、700、760、761、1050、1200px 检查布局，按 0.1px 记录品牌、按钮、链接、标题和页脚的位置与大小。两版记录相同，页面无横向溢出，760px 及以下收起网址。

- 两个应用入口均由 Enter 在当前页触发。GitHub 打开新标签页，验证 `noopener noreferrer`、空 opener、无 Referer。外部导航以本地拦截响应验证，不访问目标账户或发起真实跳转。键盘顺序为 GitHub、主题、微墨·豆瓣、康熙字典版面数据集。macOS WebKit 用 Option + Tab 纳入原生链接。
- 跟随系统时变更系统明暗并核对豆瓣图标，随后键盘或触摸循环浅色、深色和跟随系统。顶栏两项各 44px，GitHub 链接保留 14px 模糊、悬停层、1.05 倍按压和减少动态效果。箭头悬停位移为右上各 2px。
- 旧顶栏的具名 `toolbar` 改为 One 的原生 `header`，两个控件仍各有可访问名称。GitHub 链接按 Home 的纯色背景选色，未复刻针对任意图片底色的采样。未来增加底图时需重新测量。此次未作移动真机或读屏听测。
- 每版保存 8 张静态截图。顶栏前 92px 在 Chromium 四组均逐像素一致。WebKit 两组初始主题一致，系统切换后桌面深色 31 个像素、触摸浅色 27 个像素的单通道差值最多 1。正文中有意保留小字和箭头的颜色变化。

| 测项 | 原版 | One 0.1.0 |
| --- | ---: | ---: |
| 直接运行依赖 | 6 | 3 |
| 页面自身请求 | 5 | 5 |
| JS gzip | 104130 B | 67611 B |
| CSS gzip | 6446 B | 7320 B |
| JS + CSS gzip | 110576 B | 74931 B |
| 浅色网址与页脚对比度 | 3.94∶1 | 5.04∶1 |
| 浅色网址悬停 | 3.47∶1 | 5.01∶1 |
| 深色网址与页脚对比度 | 4.55∶1 | 4.74∶1 |
| 深色网址悬停 | 2.94∶1 | 5.20∶1 |

按脚本从实际请求文件用 gzip 级别 9 计量。JS 与 CSS 合计减少 35645 B（32.2%）。请求含 HTML、JS、CSS、图标与数据集图片各一份，排除两次模拟业务导航。运行时没有 Registry 请求。普通文字对比度按 4.5∶1 检查，GitHub 图标按 3∶1 检查。原版保留低对比度实测值供比较。

## 独立恢复与复验

本次保存在 One 的 `test-results/stage-8/8.2/`，不提交副本、bundle、日志、截图或 dist。迁移前提交已在 Home 远端。迁移分支仅在本机，换机需另行转移以下文件并核对 SHA-256。

| 文件 | SHA-256 |
| --- | --- |
| `home-d67a34a.bundle`，含原版历史 | `9de79e580a0aec1fc5a855ff3e7fdd9fadfd3ab992c54cd5545c72a86a6c44fa` |
| `home-one-010.bundle`，以原版为前置 | `d24da22611af260fd186da1ea68feb34f41c0cea1b78d082580050b481294abd` |

在 One 根目录执行。Home 使用 `.nvmrc` 的 Node 24.14.1、pnpm 11.9.0，One 按[换机指南](./progress.md)准备依赖和浏览器。每次在新的临时目录重放，原有工作树保持不动。

```sh
set -eu
archive="$PWD/test-results/stage-8/8.2"
tmp=$(mktemp -d)
git clone -b main "$archive/home-d67a34a.bundle" "$tmp/home"
(
  cd "$tmp/home"
  git bundle verify "$archive/home-one-010.bundle"
  git fetch "$archive/home-one-010.bundle" refs/heads/migration/one-0.1.0:refs/heads/one
  for step in one back restore; do
    if [ "$step" = back ]; then
      git switch --detach d67a34a
    else
      git switch --detach 4e5043a
    fi
    pnpm install --frozen-lockfile
    pnpm test
    pnpm lint
    pnpm build
    test -z "$(git status --porcelain)"
    cp -R dist "$tmp/$step"
  done
)
diff -rq "$tmp/one" "$tmp/restore"
node scripts/trials/home.ts "$tmp/back" "$tmp/old-report"
node scripts/trials/home.ts "$tmp/restore" "$tmp/new-report" "$tmp/old-report"
```

三次冻结安装、4 项契约测试、oxlint、TypeScript 和 Vite 生产构建均通过。回退产物与迁移前留存目录逐字节相同，恢复产物与本机迁移版逐字节相同。旧版构建曾提示未知的 `@theme`，移除旧样式依赖后提示消失。应用验收独立计数，不改变 One 的 224 项 CI。
