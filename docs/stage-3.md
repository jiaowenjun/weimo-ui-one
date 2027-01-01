# 阶段 3 · 真实应用试接与首次发布演练

2027-01-01 · [实施计划](./implementation-plan.md) · [迁移基准](./migration-baseline.md)

## 换机复验

One 从干净的 `main` 快进检查开始。远端与本地均为 `3cd7d33`，包含阶段 2 的 `9f321d7` 及跨平台测试修复 `fb70710`。同级 `weimo-ui` 为 `4ddb134`，仅作对照。Apple Silicon 上使用 Node 26.11.1、npm 11.20.0、pnpm 12.26.0、锁定的 shadcn 4.24.1、Chromium 159.0.8154.6 与 WebKit 27.2。锁文件安装后通过类型检查、生产构建和 Registry 比对。公开索引只有 `button`、`tree`、`breadcrumb`。

首次运行消费者测试时，npm 从本机旧缓存读取包元数据，无法解析 `@types/react@19.3.4`。为验收指定新的缓存目录，未修改依赖树或关闭 peer 校验。

```sh
export npm_config_cache="$(mktemp -d)"
pnpm install --frozen-lockfile
pnpm exec playwright install chromium webkit
pnpm check
```

原阶段 2 的 56 项全部通过，含 Registry 18、站点与组件 17、精简宿主 7、Base UI 与 Radix 预设各 4、迁移基准 6。

## 应用基线

两个应用均从同级仓库的干净 `main` 创建独立的本地 `trial/one-stage3` 工作树。两端均为 React / React DOM 19.3.1、Base UI 1.9.0、TS 6.0.3、Vite 8.3.5。Biji 的 React 声明为 `^19.2.7`，实际锁定 19.3.1。下表为锁定版本，两个应用与[阶段 0 摘要](../tests/migration/golden/versions.json)逐字节相符。

| 应用 | 回退提交 | Core / TagTree | 锁文件 SHA-256 前 12 位 | 入口源码 | 原版构建和测试 |
| --- | --- | --- | --- | ---: | --- |
| Douban | [5a68873](https://github.com/jiaowenjun/weimo-douban/tree/5a68873/frontend/web) | 0.4.0 / 0.5.2 | `f5b6f89466ff` | 17 | 在 frontend/web 用 pnpm 12.5.1，生产构建和 18 项测试通过 |
| Biji | [c829820](https://github.com/jiaowenjun/weimo-biji/tree/c829820/frontend/web) | 0.3.0 / 0.5.0 | `b32174fa20f9` | 18 | 在仓库根用 pnpm 11.9.0，生产构建含预算检查、13 项行为测试、类型与契约检查通过 |

用 `node scripts/trials/baseline.ts` 只读检查同级原版。工作树分别运行 `pnpm install --frozen-lockfile`，Douban 执行 `pnpm build && pnpm test`，Biji 执行 `pnpm --filter biji-react build && pnpm --filter biji-react test`。先把两份 frontend/web/dist 保存到仓库外，再在工作树中试装、检查新增依赖与文件、按新锁文件重装，重复原构建与测试。原有大分包提示、Biji 的 Vite 配置与旧包 source map 警告仍在。
