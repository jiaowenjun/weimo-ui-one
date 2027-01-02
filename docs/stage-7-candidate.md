# 阶段 7.3 · 本机隔离候选

2027-01-02。确认使用 `http://127.0.0.1:4178/`，本机候选 `0.1.0-preview.8`，静态路径 `/r/0.1.0-preview.8/`。仅监听回环地址。日常开发站继续使用 5173。7.3 未涉及正式部署或应用合并。后续应用授权范围与结果见[7.4 发布决策](./stage-7-decision.md)。回退基准为 `0.1.0-preview.7`。

## 1. 冻结构建与核对来源

从干净克隆安装冻结锁文件，使用 Node 26.11.1、pnpm 12.26.0、shadcn 4.24.1，执行 `pnpm build`、`pnpm test:migration` 与 `pnpm snapshot`。归档在独立空目录生成。工作树前后均干净。两个版本的 manifest 均在静态根目录外。

| 项目 | 候选 | 回退 |
| --- | --- | --- |
| 版本 | `0.1.0-preview.8` | `0.1.0-preview.7` |
| 源码提交 | `4ed90ce188dcafc0168bd701d92770b6743fb4dc` | `a835ab5f383f463ca02835a58da1aaee7a7ec75b` |
| manifest.json 的 SHA-256 | `c0efe1baed185aeb28b59d52d7dcf5918c59ccde9cc23b4a7f00e9fb16cd4252` | `fefe388e87b1e17c28b5a931c7df1b4c29d58173c450f913ad9c7af10a3ca1ec` |
| 静态文件数 | 158 | 158 |

- 按 manifest 检查全部路径和摘要。复核候选提交、锁文件摘要、入口依赖、目标路径和源码。与同一提交的无版本构建比较，索引和 23 份条目逐字节相同。再次申请同一版本目录得到 EEXIST，原内容复验通过。
- 两份应用回退归档的清单摘要一致。和候选对照，索引与 17 个条目未变，[其余 6 个条目](./migration-baseline.md#阶段-72-的有意差异)只涉及 4 份交付文件。两个应用的增量包均通过 Git 校验。
- 原清单的 homepage 仍保留 `https://example.invalid` 占位。隔离站以浏览器当前来源和固定版本路径生成安装命令。正式地址确定后需在源码清单更新元数据并另建版本，不直接修改已冻结的 JSON。

## 2. 候选预览和单项安装

[预览服务](../tests/candidate/site.ts)只在 4178 回环端口提供经过校验的快照字节。临时预览不缓存。首页进入按钮页，导航链接与索引顺序相同。通过 HTTP 逐份下载，158 份响应均匹配本地清单摘要。内部名、未知名、未版本化路径、归档 manifest、源码和回退版本 URL 在单版本预览中不可访问。

[示例实装](../tests/examples.test.ts)新增候选参数，沿用普通构建的相同断言。23 个入口均在独立的精简宿主上核对页面给出的完整 URL，用 shadcn 4.24.1 执行预演、实装、再装。比对源码、目标路径和包清单、锁文件。30 次示例复制均通过自定义目录、严格 TS 检查和 Vite 生产构建，在 Chromium 和 WebKit 共挂载 60 次，未报告页面错误。联动示例在单装测试后再补装第二个条目。

## 3. 隔离部署、缓存与回切

[隔离演练](../tests/candidate/accept.ts)在同一来源先提供回退版，在内存中登记候选版本路径，核验后切换文档，再切回原版。使用已归档字节，未重新打包。两版均使用与[常规演练](../tests/release.test.ts)相同的[消费端断言](../tests/consumer/delivery.ts)。

| 检查 | 结果 |
| --- | --- |
| 首次提供新版路径 | 切换前请求候选 menu.json 得到 404。发布路径后，同一浏览器再次请求得到候选原文。禁止提前推荐未部署快照和覆盖已有版本 |
| 版本资源 | 两版分别校验索引与 23 个 JSON 的 HTTP 摘要、内容类型和版本 URL。各自设置一年 immutable，按内容摘要携带 ETag 发起条件请求得到 304。文档回退后，Chromium 离线仍能从缓存读取刚才的新版菜单 |
| 错误路径 | 37 个非公开名称及 7 条站点或未版本化路径返回空的 404，均为 no-store。另用真实 CLI 尝试安装其中的 29 个名称，验证拒绝后宿主文件及依赖不变 |
| 切换顺序 | 发布新版本路径时首页和安装指南仍推荐旧版。通过命名空间合装候选全部入口、再次安装、核对源码和锁文件并在生产构建中操作后才切换 |
| 文档与回切 | 文档要求重新验证。跨版旧 ETag 得到新页面和 200，匹配的 ETag 得到 304。切换前、切到候选、切回旧版分别检查首页、目录、23 条命令和指南。回切后重装并操作旧版，原有两套版本 URL 均保持有效 |

首次执行拒绝提前切换的反例时，中断发生在测试进程内存升高期间。对象断言会把未部署快照的全部二进制内容展开为差异。改成验证同一对象并检查明确的拒绝原因，未改快照或放宽判定。完整切换和回切复验通过。上述缓存行为来自本地 HTTP 服务，未验证外部 CDN。

## 4. 用户定制保护和宿主回退

[定制测试](../tests/candidate/protection.ts)在仓库外的精简宿主中运行，未使用两个应用的工作树。

1. 通过旧版命名空间合装 card、heatmap、stats、menu、image-viewer、image-uploader，逐文件比对并操作菜单。将旧安装作为临时 Git 基线。
2. 为三份组件样式、共享的 menu.tsx 和主题 CSS 加入五份合成修改，单独提交保存。对六个新版条目和共享主题分别运行七组 `--dry-run` 和 `--diff`，预演列出预期文件，差异包含对应的本地标记。每组完成后比对源码、宿主配置和包文件摘要，未发生写入。
3. 仅在临时宿主恢复为逐字节核对的干净旧版后，使用显式新版本 URL 覆盖安装。确认变化集合仅含四份文件。重新加入合成修改，通过严格类型检查和生产构建，浏览器内打开菜单、选择编辑、确认状态文字。
4. 从保存用户修改的 Git 提交恢复宿主源码、配置和锁文件，执行 npm ci 并重测构建和交互。回退后源码与包文件摘要完全匹配保存的定制版本。真实宿主仍需逐项审核合并，回切站点不会自动回滚已安装源码。

## 本轮验收范围

| 检查对象 | 数量 | 结果 |
| --- | ---: | --- |
| 冻结候选 | 23 项单独安装、3 项隔离演练 | 全部通过，包括使用旧版宿主的升级与回退 |
| 验收工具的常规回归 | 30 项 Registry、69 项站点、23 项示例、2 项发布 | 124 项通过，保留原安装和交互断言，格式、类型与构建检查通过 |
| 候选来源 `4ed90ce` | [六项 GitHub Actions](./stage-7.md#72-远端复验) | 223 项通过。仅指已推送的 7.2，未计入本轮本机项目 |

本轮只提交测试和文档。未修改组件、正式清单、打包规则或锁文件。复验结束后已关闭 4178，未切换应用版本、创建远端标签或正式发布。

## 复验方式

保留原始归档和各自清单。两份 manifest 的 SHA-256 先与本页记录核对，再执行归档校验。脚本从清单所在的**版本目录**加载，要求本机 4178 端口空闲，测试结束关闭监听。下列命令从保留候选清单首页的 One `83c2078` 干净副本执行，依赖和浏览器见[换机指南](./progress.md#在另一台-mac-启动)。

```sh
candidate="test-results/stage-7/7.3/archive/0.1.0-preview.8"
baseline="test-results/stage-6/douban-preview7/archive/0.1.0-preview.7"
shasum -a 256 "$candidate/manifest.json" "$baseline/manifest.json"
pnpm snapshot 0.1.0-preview.8 "$(dirname "$candidate")" --check
pnpm snapshot 0.1.0-preview.7 "$(dirname "$baseline")" --check
previous="$(mktemp -d)"
git archive a835ab5 registry registry.json pnpm-lock.yaml | tar -xf - -C "$previous"
node tests/examples.test.ts --candidate "$candidate"
node tests/candidate/accept.ts "$candidate" "$baseline" "$previous"
```

候选测试会占用同一端口，两条 node 命令顺序运行。第一条检查页面给出的安装命令和示例，第二条检查两份已冻结版本，包括针对这次六个变化条目的宿主保护。普通 `pnpm test:release` 仍在临时目录新建演练版本，完整 `pnpm check` 不依赖本机归档。

换机时将两版完整目录与应用 Git 增量包一并单独保管，测试产物均不提交。缺少归档时，可在新克隆中从对应干净提交安装冻结依赖，用 `pnpm snapshot` 到新目录重建对照样本。核对摘要前不能把重建产物当作原件。临时宿主和旧版源码副本不参与 One 的安装分发。

## 候选 HTTP 摘要

以下是从 4178 下载所得的字节摘要，与候选 manifest 逐项核对。文件均位于 `/r/0.1.0-preview.8/`。

| 文件 | 与 preview.7 比较 | SHA-256 |
| --- | --- | --- |
| `animated-number.json` | 一致 | `5a92358cbd07410eb0d0c5d3fd8c1bc95f35541e51e3022e5f17fa900f87e684` |
| `breadcrumb.json` | 一致 | `1a1dfb5613cbbb0ea3f3322a8b788392337e10243361400511c8b804bdf53578` |
| `button.json` | 一致 | `5bf5341ebfacc351c04335c9574b5330c96631c982d3304098b5fb854e346c55` |
| `card.json` | 有变化 | `96fbf257294da576d209aa6d3a811d1b34b2d7da4b725dceb7e3c91c1be2fb39` |
| `composer.json` | 一致 | `6138d2d046501d2d56e7f49374711629a7307bc745cd7f0968cad5f45e4c2321` |
| `dialog.json` | 一致 | `6d2b9b8a58e0d447b64a739d8f265519061fc73cb2eff3feb51f87c67dfdc321` |
| `document-card.json` | 一致 | `4905730edb5e5842ddf7a595bf6015a83fd8fde6c301f84242fa8ab0bfc29aff` |
| `document-view.json` | 一致 | `1c0cd67bae7324ca64bdd96081265b7d01d4401360d2074c051922614218cad9` |
| `glass-label.json` | 一致 | `098414ac9face3d4e7e345a2a1576a47c48371896fc77ab400e1733316b9c386` |
| `heatmap.json` | 有变化 | `3eafed71c5cf8a361acb181c2c83b575af4907c68fbb7d0b98490fa141f6cea1` |
| `image-cutout.json` | 一致 | `0a5374a72aa1c7e965b098990ffe6be8902a08706a32c2923ddb8ad5c1cd98d6` |
| `image-uploader.json` | 有变化 | `8ba9456262f9b00f730cc9f0f74d7bc997f3f6954ebca43b989a05440351fd62` |
| `image-viewer.json` | 有变化 | `72b7bc70b5376a7c4b64fb8ffbdc3f649787ce226576a1264d95fc27a4c612ab` |
| `menu.json` | 有变化 | `f8ceacdcf5eda2b0469098243fbaff3dc0f2a877e56673f0f1059d39010a5e7d` |
| `mini-site.json` | 一致 | `72746ff09e4558861bb43336ce9f10c9436ca7cb1fbe24fd706cf7a1a08d4f6a` |
| `notice.json` | 一致 | `5c8c1e4f8e0734296b09c39d585ac902018879881a85ea4bdfb0935f7670ef76` |
| `registry.json` | 一致 | `832458322fe5f77885b94fc97bb3857e74659284a5d37c2462c5c6c9508a0edd` |
| `sidebar.json` | 一致 | `b45d8a7b8efbd2eef429e8d81fa649a2a47948eabdc2759a68d7cecca884db38` |
| `site-shell.json` | 一致 | `c5e072028d507a87815e0f27eceeb743678b41c43efce58413153b4c0da767eb` |
| `slider.json` | 一致 | `0650e0cd65743cdf8926234286ca3fd359ed0b229a28ec3f8fad6f82e8738590` |
| `stats.json` | 有变化 | `04a92ed5fe550646d5b89800973aafeb99a35f75eeb1e3b7c5586f0ffc8f3a06` |
| `switch.json` | 一致 | `bc5dfc4fc9b8ce8b712d24d692b5d60b7d5137a1853dce6102a830c6fc919320` |
| `toolbar.json` | 一致 | `27d5b1644a8fde9d1d83b710f820ffe25a072dcc30c970597267c4bba06534b5` |
| `tree.json` | 一致 | `3c9499314508175af98f6bff894f359a5baf2e5a9147ab138d3ec7624e76eb06` |
