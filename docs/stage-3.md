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
