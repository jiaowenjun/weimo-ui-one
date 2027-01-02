# 阶段 8.2 · Home 迁移与上线

2027-01-02　**[Home](https://weimo.ink/) 已上线。** [四个提交](https://github.com/jiaowenjun/weimo-home/compare/d67a34a...4e5043a)已合入 Home main，线上版本为 `4e5043a`，应用版本号仍为 0.2.3。独立工作树 `../weimo-home-one-010` 与本地分支 `migration/one-0.1.0` 保留。回退使用[原站 `d67a34a`](https://github.com/jiaowenjun/weimo-home/tree/d67a34a)。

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

## 上线与回退

2027-01-02 13:59:36（北京时间）。One 的 `afc5173`、`6d01aab`、`8e4da44` 已[推送至 main](https://github.com/jiaowenjun/weimo-ui-one/compare/43f9ce3...8e4da44)。本轮以远端分支指向为准，未查询六项 Actions 的结果。从 Home 迁移分支的干净克隆冻结安装，复跑 4 项测试、oxlint、类型检查、生产构建和双引擎对照。8 个组件文件与正式条目逐字节相符，dist 与前次独立恢复版一致。随后以 `--ff-only` 将 Home main 从 `d67a34a` 快进到 [`4e5043a`](https://github.com/jiaowenjun/weimo-home/commit/4e5043ae20f18343acc552db502f37a5cec0ce54)，推送并核对远端完整提交号。

### 静态制品与公网验收

- 按独立站的 `/opt/weimo-home/DEPLOYMENT.md` 操作。先验证旧版签名、摘要和共享资源。用本次临时签名密钥对含 `REVISION` 和 5 份站点文件的清单签名。仅传输静态文件、版本标识、清单、公钥与签名。公钥与清单摘要通过已认证 SSH 独立核对，两端均验签成功。签名私钥未落盘。
- 发布目录为 `/opt/weimo-home/releases/4e5043ae20f18343acc552db502f37a5cec0ce54/`。先核对同名图片，只向 `shared/assets/` 新增 `index-CnmBgQWo.js` 和 `index-DPS6tn3T.css`。确认 Nginx 用户可读，新资产在公网可取且首页仍是原版，再用同目录临时软链接原子替换 `current`。未更改 Nginx 配置、其他站点、服务和数据库。
- `/` 和 `/index.html` 均为新版 HTML，使用 `no-cache`。携带旧 ETag 取得新版，携带新版 ETag 返回 304。图标及 3 份指纹资源与签名清单一致。新旧 JS、CSS 与共用图片均为一年不可变缓存，JS、CSS 返回 gzip。两个应用入口分别 301 到 [Douban](https://weimo.ink/douban/) 和[康熙字典版面数据集](https://weimo.ink/kxzd-dataset/)，目标均返回 200。
- 上线前后分别用 Chromium、WebKit 访问生产首页，限制为页面静态资源的只读请求，在浏览器内拦截业务导航与 GitHub 新窗口并检查目标。复验 8 个宽度、系统及手动明暗、触摸、键盘、焦点、对比度及磨砂反馈。新版公网 8 张截图与干净构建逐像素一致。旧版 WebKit 桌面两张截图与旧本机记录的差异限于数据集图标区域。
- 另比对 22 项相邻页面、资源及健康检查。21 份 GET 响应摘要和字体 HEAD 响应元数据与上线前一致。Nginx 及 Timu、Biji、Biji WDF、Douban、OCR 的进程号和启动时间未变。One 正式版及两份 `preview.7` 本机原件复验通过。

| 留存文件 | SHA-256 |
| --- | --- |
| 新版 `signer.pub` | `d48ffc246060236b16f55282b4e8d239b7be21222221866f31cb89b0395d98eb` |
| 新版 `SHA256SUMS` | `ad89f4f8cc28db1ed93d397cfa0fc29552462da308a418a450419a46838b3f4f` |
| 新版 `dist/index.html` | `79db3b8a058349c07cdeda5808667aa82d354e9de372aba467ff378eca0dee63` |
| 原版 `signer.pub` | `787c69783a60c5ef4bace9f4cf46c87296208962c9b6a5772c10c797eb4b79bf` |
| 原版 `dist/index.html` | `273caa9f70a8977a190a1d5bb4c26e9b78186dc835541435a19cc19818b4a7f6` |

### 线上回退

1. 在 `/opt/weimo-home` 确认 `current` 仍指向上述新版。若已有后续版本，先核对新版本记录。回退目标为 `releases/d67a34a81593961e62452d8fbc18285c06ff6324`。
2. 核对目标的 `REVISION`、上述公钥摘要和旧首页摘要。在目标目录运行 `openssl dgst -sha256 -verify signer.pub -signature SHA256SUMS.sig SHA256SUMS`、`sha256sum --strict -c SHA256SUMS`，确认每个指纹文件与 `shared/assets/` 对应文件相同且 Nginx 用户可读。
3. 需要回退时在站点根目录创建指向目标的独立临时软链接，再次核对当前版本，使用 `mv -Tf` 原子替换 `current`。保留两版目录和全部共享资源。复核两个 HTML 入口、图标、脚本、样式、图片、相邻应用与字体。无需重载 Nginx。
4. 本次上线后已只读验证回退前置条件，未在公网切回旧版。签名制品、验收日志、截图与切换脚本在 One 本机 `test-results/stage-8/8.2-release/`，不跟踪进 Git。

## 独立恢复与复验

本次保存在 One 的 `test-results/stage-8/8.2/`，不提交副本、bundle、日志、截图或 dist。两个版本均可从 Home 远端 main 的历史检出。以下为仅使用本地备份的独立恢复方式，离线转移时核对 SHA-256。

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
