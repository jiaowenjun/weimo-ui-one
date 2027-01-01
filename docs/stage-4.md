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

## 4.3 · 浮动工具栏

- [Toolbar](../registry/weimo/toolbar.tsx) 以 Core `src/components/layout/bars/float-bar` 和原站 `components/bar/` 的 FloatBar 预览为准。保留三槽、各槽与框架自定义类、根节点引用和空白处点击穿透。提供 `aria-label` 命名工具栏。Biji 现有标签栏会把多个操作组合在槽内，因此这里直接支持原生按钮、链接和包裹它们的按钮组，不要求逐个替换子组件。
- 焦点在可用项之间循环，跳过禁用和隐藏操作，方向键支持 RTL，Home / End 到达首尾。操作移除时 Chromium 在节点断开之前就会发出失焦事件。初版把这当作离开工具栏，导致焦点落在页面上。修复后等待 DOM 更新完成再判断，焦点移交到相邻项。焦点在栏外时保持不变。空间不足时工具栏自己横向滚动，按键导航会显示目标操作。
- 在两个浏览器中，592 × 28px 的预览分为 288 / 0 / 288px 三槽，槽间相隔 8px。左侧标题高 27px，右侧搜索按钮 28 × 28px，与 56 × 28px 的确认、关闭组合相隔 6px。图标 16px，磨砂模糊 14px，按压缩放 1.05 倍、150ms ease，悬停色层 180ms，材质换色 160ms。
- 对照时发现原站 WebKit 标题宽 61.78125px，初版为 61px。恢复 `text-rendering: optimizeLegibility` 后一致。Core 磨砂刷新使用交替的 0.001px 位移，两边按相同坐标采集。把文档站渐变恢复为整数 RGB 后，Chromium 的深色画布消除 1 级色差，剩余 27 个差异像素均在图标按钮区域。隔离实验确认源自叠放与裁剪。恢复磨砂图标按钮的 `isolation: isolate`、裁剪及图标下方的悬停层。修复前两端新增图层断言均失败，修复后通过。最终浅深色 4 对工具栏 PNG 均逐字节一致。
- [宿主交互回归](../tests/components/toolbar.checks.ts)覆盖按钮、分组、链接、移除和禁用、方向、返回焦点、空白点击、175px 容器滚动、320px 触控模拟、减少动态。另有[站点回归](../tests/components/toolbar.test.ts)验证三栏尺寸、图层顺序、动画时长、按压、换色和键盘触发。触控手势在 Chromium 通过 CDP 模拟。WebKit 验证点按和窄屏键盘导航。
- 三类宿主各自单装和复装只写入 3 份文件，零新增运行包。下表为[独立示例](../site/examples/toolbar.tsx)相对各自空宿主的生产 gzip 增量，包含示例自身。预览中的磨砂按钮通过独立 `button` 成品组合，标题仅用于文档站。

| 宿主 | JS | CSS |
| --- | ---: | ---: |
| 精简 Vite | 1,411 B | 1,536 B |
| Base UI / Nova | 1,482 B | 2,243 B |
| Radix / Nova | 1,447 B | 2,243 B |

## 本组复验与回退

1. 运行 `pnpm check`。共 75 项，含 Registry 19 项、站点与组件 25 项、精简宿主 10 项、预设 12 项、升级 1 项、快照 2 项、迁移基准 6 项。构建同时执行严格类型检查、清单与生成内容核验。换机见[复验指南](./progress.md)。
2. 另以真实历史 `3cd7d33` 跑[跨版本混装](../tests/upgrade.test.ts)。保留原按钮并装树后再装三个控件，只增加 6 个文件，共用主题，包清单和锁文件未变。对三个入口分别写入定制，再运行 `--dry-run` 和 `--diff`。CLI 4.24.1 的组合差异默认展示前五个文件，按路径补查被截断的工具栏。三处手改均能查到，文件摘要保持不变。临时宿主提交后回退源码、来源和锁文件，冻结重装并操作原按钮。
3. 从 `50cb37a` 导出旧版文档站与三个入口，和当前六个入口分别构建[两份预览](../tests/release.test.ts)。校验每版文件、缓存、部署后复装、组合操作与推荐回切。旧地址访问三个新入口返回 404，当前版本可独立安装。私有子项不提供安装地址。
4. 补验本机开发服务，1100px 桌面和 320px 模拟触摸视口均能打开这三个页面并展开示例，未出现整页横向滚动。三个 Registry 响应均与生产构建一致。控件额外采集的 24 对截图使用[相同视口与坐标](./migration-baseline.md#阶段-4-的控件基准)。截图比较覆盖静止状态，动画、键盘、表单与焦点通过浏览器行为另验。
5. 另将暂存内容导出到仓库外的新目录，单独运行 `pnpm install --offline --frozen-lockfile`、`pnpm build`、`pnpm check:registry`、`pnpm test:registry` 和 `pnpm test:site`。286 个包从本机缓存恢复，清单 19 项与站点 25 项通过，`dist/r/` 与工作区构建的内容逐文件一致。没有使用原仓库的源码、依赖或构建产物。

本组采用 macOS 的 Playwright Chromium 和 WebKit，尚未覆盖移动真机或读屏软件。使用 Core 和 Biji 作为实现与调用方式的参考，未替换真实应用中的控件。未部署生产 Registry，阶段 4 的弹层、展示与布局尚待迁移。
