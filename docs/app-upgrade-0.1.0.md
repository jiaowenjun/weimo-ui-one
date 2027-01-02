# 应用升级到 One 0.1.0

2027-01-02。桌面使用 Node 26.11.1。先对照[正式版归档](./registry-release.md)校验 [Registry 索引](https://weimo.ink/one/r/0.1.0/registry.json)与 23 个条目的 HTTPS 响应，24 份文件均匹配 `v0.1.0`（`ed87c21`）。保留两个应用各自的 [preview.7 归档与旧分支](./stage-6-acceptance.md)。下述升级使用同级的独立工作树和各仓库的本地分支 `upgrade/one-0.1.0`。不改变应用 main、线上站点及数据。

## 安装与比对方法

在各自的 `frontend/web` 使用官方 shadcn 4.24.1。先逐字节核对已安装文件与对应 preview.7 清单，再预演每个成品入口。以下以统计为例。

```sh
REGISTRY=https://weimo.ink/one/r/0.1.0
pnpm dlx shadcn@4.24.1 add "$REGISTRY/stats.json" --dry-run
pnpm dlx shadcn@4.24.1 add "$REGISTRY/stats.json" --diff src/components/weimo/stats.module.css
```

逐项核对目标文件、共享文件及定制内容。仅对已核准且与旧版一致的入口使用 `add "$REGISTRY/stats.json" -y --overwrite`，有定制时先人工合并。每项变更独立复装、构建、验收、提交。其余入口普通安装，内容相同不生成空提交。最后对 12 个完整 URL 组合预演、安装并重复安装，核对全部文件、依赖、组件配置、锁文件和 Git 状态。

在独立副本用冻结锁文件构建两个版本。Playwright 运行真实宿主生产包，用本机固定响应隔离业务请求，禁止外部请求。Chromium 和 WebKit 各测桌面浅色和模拟触摸深色。对比接口路径及次数、资源请求和 gzip 字节数、布局、焦点与截图。下述体积按浏览器实际加载的文件逐个 gzip 后相加，区别于整站构建预算。

## Douban

`../weimo-douban-one-010` 从 `8570ab9` 升级至 `dfd2295`。12 个直接入口沿用 [Web 清单](./stage-6.md)，38/38 份文件等于正式版。9 个入口无差异。无宿主代码、运行依赖或锁文件变更。pnpm 12.5.1 每项运行冻结安装、peers、18 项测试、lint、oxlint 零警告检查、TypeScript 和 Vite 生产构建。

| 提交 | 结果 |
| --- | --- |
| `cba5013` stats | 统计标签浅色由 #bdbdbd 改为 #707070，深色由 #595959 改为 #969696 |
| `95ee543` heatmap | 月份使用相同配色，热力图数据、网格和交互保持 |
| `4776449` card | 内置箭头提高对比度。列表使用自定义折叠按钮，实测外观、位置及 280ms 标题动画保持 |
| `dfd2295` 文档 | 记录正式地址、复装与回退步骤 |

导航、列表、分页重试、手动操作、同步共 20 组对照通过，依次为 11、13、14、13、12 次 API 调用。额外验证分面与面包屑、评分、按钮及下载链接、CSV、抽屉和内层弹窗回焦、通知。触摸行高 44px，保留中性圆角底色。首次截图捕获标签切换中的过渡帧，改为等动画结束再复查。稳定截图的可见差异集中在统计标签和月份，另有少量抗锯齿像素。JS gzip 保持 182,180 字节，CSS 从 12,003 增至 12,014 字节。

下例从 One 根目录运行，两个参数目录分别指向基线和升级后的应用工作树。

```sh
node scripts/trials/douban-compare.ts "$old/frontend/web/dist" "$new/frontend/web/dist" "$(mktemp -d)" --from-preview7
```

从仅含 main 的全新副本导入增量备份、切回 `8570ab9`、再恢复 `dfd2295`。三轮均执行上述检查，dist 与对应版本逐文件一致。本机 `test-results/one-0.1.0/douban-0.1.0.bundle` 的 SHA-256 为 `226a4c0e85f0d7400e48ae0720b490d6f93207e8521f9569d4de117e7e9b795e`。
