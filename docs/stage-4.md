# 阶段 4 · Core 成品迁移验收

[实施计划](./implementation-plan.md) · [阶段 3](./stage-3.md) · [按需安装与回退](./registry-delivery.md)

基线为 One `50cb37a` 与 [Core 0.4.0](https://github.com/jiaowenjun/weimo-ui/tree/4ddb134/packages/weimo-ui-core)。在仓库外导出旧提交，用 pnpm 12.15.0 冻结安装并构建 Core 文档站。Chromium 159 与 WebKit 27.2 在 1100 × 850、DPR 1 的同一台 Mac 分别记录浅深色页面。对照用源码、截图及临时工程不参与 One 构建。保留原实现的 MIT 声明与来源。

## 4.1 · 滑块

- [Slider](../registry/weimo/slider.tsx) 从阶段 1 的试迁文件直接迁入，保持原有 ariaLabel、min、max、value 和 onValueChange 受控接口。原生 range 负责操作与表单，增加 name、form、step 和 disabled。步长从 min 起算，非法步长回退到 1，超界或未对齐的值显示最近有效档位。无有效区间时固定在下界并禁用。宿主不回传时不改变显示。
- 140 × 20px、4px 轨道、14px 滑块保持不变。按住时立即跟随，其他变更延续 300ms ease-out。触摸区高 44px，减少动态时取消过渡，强制颜色使用原生外观。文档的灰度滑块也使用同一个成品。
- [三类宿主回归](../tests/migration/slider.test.ts)直接从正式构建安装。Chromium、WebKit 在浅深色的 0、50、100 共 12 份 PNG 与旧版逐字节一致。无全局重置时外径仍为 14px。保留旧入口残留反例和原阈值。新增[表单和交互用例](../tests/components/slider.checks.ts)覆盖小数、非整除上限、方向键、拒绝回传、禁用、手指点按、鼠标打断动画、减少动态及 Chromium 触摸拖动。
- 实际 shadcn 4.24.1 单装及重复安装均写入同一组 3 个文件，没有新增运行包。精简宿主示例相对空宿主增加 553 B JS 和 1,468 B CSS，按 gzip 9 计。Registry 19 项、站点与组件 23 项、三种安装、额外交互及两项发布演练通过。阶段 3 的版本路径继续对 slider 返回 404，新版本可独立安装。

## 4.2 · 开关

- [Switch](../registry/weimo/switch.tsx) 合并 Core 的 LabeledSwitch 和开关外观，保留 ariaLabel、checked、labelOn、labelOff 和布尔回调 onCheckedChange。状态文字可省略。原站两种引擎的操作顺序都是初始开启、点文字仍开启、空格关闭、回车开启、点轨道关闭。One 采用原生复选框和 switch 语义，补上回车，阻止误提交。文档各预览卡也复用这一入口。
- 轨道 34 × 18px，滑钮 14px，左右内缩 2px、行程 16px。状态文字 12px，文字和轨道相隔 6px。轨道背景和滑钮位移都为 160ms ease。保持原版点击文字不触发。触摸只扩大实际命中区到 44 × 44px。减少动态取消过渡，焦点使用 One 品牌色。
- 初版构建将混色提前取整。改为保留 HSL 分量到运行时再混合，恢复 Core 的 27.75% / 83.4%。文档卡的亚像素坐标曾造成截图多出一行。固定到相同整数坐标和底色后，两个引擎、浅深色、开关两态共 8 张轨道 PNG 与原站逐字节一致。文字框两端实测高度均为 14.390625px。
- [回归](../tests/components/switch.checks.ts)检查两段过渡、中途反向、禁用、拒绝回传、品牌明暗组合和键盘焦点。选中后提交 name 与 value，禁用或未选中不提交。required 使用浏览器原生约束。表单重置以宿主的受控值为准，可在 onReset 更新状态。
- 三类真实宿主均实装、复装、编译与操作通过。3 个文件，零新增运行依赖。精简宿主示例增加 467 B JS、1,521 B CSS。Base UI 为 449 B / 2,273 B，Radix 为 439 B / 2,273 B。版本部署及推荐回退通过。
