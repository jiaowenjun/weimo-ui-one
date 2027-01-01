# 阶段 4 · Core 成品迁移验收

[实施计划](./implementation-plan.md) · [阶段 3](./stage-3.md) · [按需安装与回退](./registry-delivery.md)

基线为 One `50cb37a` 与 [Core 0.4.0](https://github.com/jiaowenjun/weimo-ui/tree/4ddb134/packages/weimo-ui-core)。在仓库外导出旧提交，用 pnpm 12.15.0 冻结安装并构建 Core 文档站。Chromium 159 与 WebKit 27.2 在 1100 × 850、DPR 1 的同一台 Mac 分别记录浅深色页面。对照用源码、截图及临时工程不参与 One 构建。保留原实现的 MIT 声明与来源。

## 4.1 · 滑块

- [Slider](../registry/weimo/slider.tsx) 从阶段 1 的试迁文件直接迁入，保持原有 ariaLabel、min、max、value 和 onValueChange 受控接口。原生 range 负责操作与表单，增加 name、form、step 和 disabled。步长从 min 起算，非法步长回退到 1，超界或未对齐的值显示最近有效档位。无有效区间时固定在下界并禁用。宿主不回传时不改变显示。
- 140 × 20px、4px 轨道、14px 滑块保持不变。按住时立即跟随，其他变更延续 300ms ease-out。触摸区高 44px，减少动态时取消过渡，强制颜色使用原生外观。文档的灰度滑块也使用同一个成品。
- [三类宿主回归](../tests/migration/slider.test.ts)直接从正式构建安装。Chromium、WebKit 在浅深色的 0、50、100 共 12 份 PNG 与旧版逐字节一致。无全局重置时外径仍为 14px。保留旧入口残留反例和原阈值。新增[表单和交互用例](../tests/components/slider.checks.ts)覆盖小数、非整除上限、方向键、拒绝回传、禁用、手指点按、鼠标打断动画、减少动态及 Chromium 触摸拖动。
- 实际 shadcn 4.24.1 单装及重复安装均写入同一组 3 个文件，没有新增运行包。精简宿主示例相对空宿主增加 553 B JS 和 1,468 B CSS，按 gzip 9 计。Registry 19 项、站点与组件 23 项、三种安装、额外交互及两项发布演练通过。阶段 3 的版本路径继续对 slider 返回 404，新版本可独立安装。
