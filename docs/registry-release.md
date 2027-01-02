# One Registry 首次公开发布

**2027-01-02 11:28（北京时间）[文档站](https://weimo.ink/one/)与[固定版本索引](https://weimo.ink/one/r/0.1.0/registry.json)已上线。** 按[阶段 7.4 决策](./stage-7-decision.md)落实正式发布。此次只发布 One 的文档站及 23 个成品，沿用官方 shadcn CLI，组件源码由宿主管理。发布当时两款应用仍使用 `preview.7`。后续[应用升级与回退](./app-upgrade-0.1.0.md#上线与恢复)覆盖 Douban Web 与 Biji WDF 测试站。

## 地址与缓存

| 对象 | 正式地址或策略 |
| --- | --- |
| 文档与指南 | `https://weimo.ink/one/`、`https://weimo.ink/one/guide/`，使用现有 HTTPS 证书。HTML 使用 `no-cache` 和 ETag，每次重新验证 |
| 首版 | `0.1.0`，[v0.1.0](https://github.com/jiaowenjun/weimo-ui-one/tree/v0.1.0) 已指向清单记录的源码提交 |
| 固定索引 | `https://weimo.ink/one/r/0.1.0/registry.json` |
| 命名空间 | `"@weimo": "https://weimo.ink/one/r/0.1.0/{name}.json"` |
| 版本 JSON 和带指纹的资源 | `public, max-age=31536000, immutable`。每个版本独占目录，禁止覆盖，保留旧版本和被引用的资源 |
| 未知、内部、缺少版本与归档清单路径 | HTTP 404 与 `no-store`。不使用主站 HTML 回落，不发布 manifest、源码树、私有子组件入口或无版本别名 |

## 执行顺序

1. 先验证 7.4 远端结果。更新清单首页，统一子目录下的资源、导航、示例、品牌预览和命令。使用发布提交的干净克隆、冻结依赖和新目录构建。验收六项 CI、逐项示例、版本化安装、缓存、宿主定制与回退。单独保存原件、摘要和日志。
2. 只在现有 HTTPS 站点下增加独立的 `/one/` 路由。保存原配置和站点响应基准，核验已验收的文件清单，检查 Nginx 配置再平滑加载。先提供固定版本目录，文档暂不推荐新地址。检查真实网络的 HTTPS 响应、内容类型、摘要、404、缓存及条件请求。
3. 用官方 CLI 从公网命名空间合装、重装和操作 23 个成品，拒绝私有名称，核对宿主源码和锁文件。通过后切换文档目录，逐页核对命令、示例静态文件和指南，复验同域其他站点。发布记录与源码提交分别保存。

## 回退顺序

1. 本次上线前 `/one/` 没有独立站点，未匹配请求由主站首页处理。上线前如果路由有误，恢复原配置，检查配置并平滑加载。已提供可用版本后，优先撤下文档推荐，保留固定版本 URL。首次上线没有上一份正式文档时，撤销文档链接并让文档路径返回不缓存的 404，保持其他站点可用。
2. 后续发布先切回上一个已验收的文档和安装命令，核对 HTML 重新验证和旧地址复装。不得原地修改已发布 JSON。发现内容问题时另建补丁版本，重新通过检查。使用外部缓存服务时同时刷新可变页面，避免改写版本资源。
3. [原始 `preview.7`](./stage-7-candidate.md#1-冻结构建与核对来源) 保留在本机两份独立归档中，来源 `a835ab5`。仅用作本机演练与应用恢复基准。它没有公开 URL，不把公网用户引到本机。宿主先保留本地改动，再从 Git 恢复安装前的组件、配置和锁文件，按恢复后的锁文件重新安装、构建并复验。详见[交付流程](./registry-delivery.md#运维顺序)。

## 冻结版本和复验

首次构建使用 Node 26.11.1、pnpm 12.26.0、shadcn 4.24.1。以 `ed87c21` 的干净克隆和冻结锁文件执行 `pnpm build`，然后在新归档目录执行 `pnpm snapshot 0.1.0 <归档目录>`。下表用于验证原件。重新构建请使用其他空目录，并独立对照摘要。

| 项目 | 值 |
| --- | --- |
| 源码提交 | `ed87c21a3b613ea888a07ee75475a5ade7c98445` |
| manifest.json SHA-256 | `83237a2ef8a2e2a0c628b1ac168085393db22a95dffb6830452ac52b5a5621e3` |
| 版本索引 SHA-256 | `887180e5ba2cb729c3e1ba70c265fd455a894555d258ff781caa12a469807703` |
| 首次传输的 dist 压缩包 SHA-256 | `75dced5eed4f81fdee6ca80cffc6210ed9d2ca232490570f78536cca0cb2c32f` |
| 归档内容 | 159 份文件，含 24 份 Registry JSON、84 份指纹资源、51 份 HTML。清单和验收记录放在服务目录外。 |

与 `preview.8` 对比，23 个组件 JSON 逐字节相同。索引仅更新首页。依赖、锁文件和安装目录不变。子路径适配改动位于站点和构建工具，保留根路径开发预览。正式地址从清单首页读取，文档站的侧栏、首页跳转、联动示例、iframe 和品牌页均使用同一构建前缀。

复验使用包含 `3eed93a` 的验收脚本和本次正式归档。首次跨路径演练中，脚本使用浏览器路径查找归档文件，误将 `/one` 带入菜单键。修正路径后用相同原件重跑，23 项单装和 3 项隔离演练通过，含 30 次示例复制、双浏览器挂载、跨版文档切换、旧版复装、离线缓存、用户定制与宿主回退。两份 `preview.7` 原始归档均通过独立校验。

下列命令在 One 根目录顺序执行。先核对清单摘要，确保 4178 端口空闲。复验历史版 `preview.8` 时使用 `83c2078` 对应的源码及旧首页清单。

```sh
archive=test-results/stage-7/first-public/archive
release="$archive/0.1.0"
baseline=test-results/stage-6/douban-preview7/archive/0.1.0-preview.7
shasum -a 256 "$release/manifest.json" "$baseline/manifest.json"
pnpm snapshot 0.1.0 "$archive" --check
pnpm snapshot 0.1.0-preview.7 "$(dirname "$baseline")" --check
previous="$(mktemp -d)"
git archive a835ab5 registry registry.json pnpm-lock.yaml | tar -xf - -C "$previous"
node tests/examples.test.ts --candidate "$release"
node tests/candidate/accept.ts "$release" "$baseline" "$previous"
```

## 生产路由与恢复点

使用[独立 Nginx 配置](../ops/one.nginx.conf)。在服务器的私有 Unix 套接字上预演，先登记版本，再挂载文档，最后撤下文档。逐份核对 159 份文件的内容及 304，检查目录路径和 404。回退后固定版本仍能读取。公网操作只在现有 HTTPS server 内增加一条 include，保留原有 `/ui/` 规则。

- 每份归档在站点根目录下的 `releases/<版本>/one/` 独立保管。将 `static/one/r/<版本>` 指向对应版本的 Registry，指纹资源追加到 `static/one/assets/`。同名资源必须同摘要。原版清单、传输包和切换前的站点配置独立备份。
- `current` 仅选择文档版本。切换前确认新版本和旧链接状态，在同一文件系统生成新链接，以原子重命名切换。回滚时用保留的上一个版本重复此操作。首次发布需撤回文档时，先核对 `current` 仍指向本版，仅移走这个符号链接。原件和版本目录继续保留。
- 遇到路由故障，核对是否有后续运维改动，只撤销本次增加的 include。校验 Nginx 配置后平滑加载，复核主站、两款应用和服务健康状态。首次恢复到原站配置会同时下线 One 路由，仅用于路由级故障。
- 登记版本后运行第一条命令。通过实装、重复安装和交互检查后才能切换推荐文档，再运行第二条。沿用上文的 `release` 变量。

```sh
node tests/candidate/public.ts registry "$release"
node tests/candidate/public.ts docs "$release"
```

## 上线验收结果

| 验收环节 | 结果 |
| --- | --- |
| [7.4 远端结果](./stage-7.md#74-远端复验) | 6 个提交已推送，六项 CI 首次运行通过，共 223 项 |
| [正式版六项 CI](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53240609953) | Ubuntu 133、核心预设 8、控件预设 18、业务预设 20、示例与兼容性 39、macOS 6，合计 224 项，无失败、取消或跳过。新增浏览器测试覆盖正式子路径与跨页链接 |
| 先提供版本目录 | 文档入口返回不缓存的 404。索引和 23 个 JSON 均返回正确类型、摘要及长期缓存头。使用 ETag 发起条件请求得到 304。内部名、未知名、未版本化及归档路径均返回不缓存的 404 |
| [实际公网安装](../tests/candidate/public.ts) | 官方 CLI 分别通过 HTTPS 直链和命名空间合装、重装 23 个入口，检查源文件、依赖、锁文件、生产构建和浏览器交互。29 个非公开名称安装失败，宿主源码和包文件保持不变 |
| 切换文档 | 159 份文件的公网解压后字节、缓存指令和条件请求全部通过。首页、目录、23 个组件命令、指南命名空间正确。无尾斜杠入口保留查询参数并转至正式目录 |
| 浏览器与其他站点 | Chromium、WebKit、Firefox 复核 6 个代表页面、安装区、API、嵌入页面、指南、品牌返回、移动侧栏与回焦。Firefox 使用独立配置目录，等待指南内容挂载后核对命名空间。同域 13 个既有路径在两次切换后状态和响应摘要均保持不变。未调整其他应用和后端服务 |

验证对象是现有 HTTPS 入口和 Nginx 的实际响应，没有新增独立 CDN。未在公网执行停站回切。回退分别在服务器隔离实例和本机真实宿主验证。后续需要覆盖新 CDN 或变更域名时，应在切流前重新核对响应、实装和缓存行为。
