# 阶段 6 · 整体验收

2027-01-01，One `3b9173f`、Douban Web 和 Biji Web 通过阶段 6 验收。两款应用的迁移代码和备份仍只保存在本机，未合并到应用主线。未公开发布 Registry，也未部署生产站点。实际后端、线上缓存、真机、桌面壳和读屏体验仍需在上线前验证。

本页保留首次整体验收时的版本和实测结果。后续 One `86e99be` 的 [181 项远端测试](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53139852489)全部通过。两条本地分支均已升级到 `preview.7`，最新备份和回退步骤见 [Douban `8570ab9`](./stage-6.md#douban-升级到-preview7) 和 [Biji `46bb978`](./stage-6-biji.md#biji-升级到-preview7)。

## One 交付验证

从 `78cbd26` 向 GitHub `main` 推送了 [Registry 修复](https://github.com/jiaowenjun/weimo-ui-one/commit/d0ad7e85b1125a5dcc2da398d241dc52c2a198d5)、[Biji 对照脚本](https://github.com/jiaowenjun/weimo-ui-one/commit/e1eaac46c0a2871f4b8fbf7a3ee8adc2556a9060) 和[迁移记录](https://github.com/jiaowenjun/weimo-ui-one/commit/3b9173f8b76b91a1acc60b25c56940c84c890db3)。[GitHub Actions 53134994519](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53134994519) 的五项任务一次通过。按各测试进程的结果汇总，共 179 项通过，零跳过。应用分支未上传，下文的真实应用验收在本机执行。

| 任务 | 覆盖范围 | 通过 |
| --- | --- | ---: |
| [Ubuntu 主任务](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53134994519/job/164539743279) | Registry 30、站点与组件 64、消费者 30、升级 1、发布回退 2 | 127 |
| [核心预设](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53134994519/job/164539743281) | Base、Radix 的按钮、交付探针、树与路径 | 8 |
| [控件预设](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53134994519/job/164539743252) | 9 个控件分别安装到两种宿主 | 18 |
| [业务预设](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53134994519/job/164539743034) | 10 个业务入口分别安装到两种宿主 | 20 |
| [macOS](https://github.com/jiaowenjun/weimo-ui-one/actions/runs/53134994519/job/164539743282) | 浏览器行为和迁移基准 | 6 |

本机使用干净的 One 克隆，Node 26.11.1、pnpm 12.26.0 冻结安装，分组执行 `pnpm check` 的全部检查。格式、严格类型、构建和 Registry 产物一致性通过。23 个公开条目共引用 64 个不同文件。用 `3cd7d33` 的源码复验双向混装、定制保护和 Git 回退，用 `5c6bac5` 的站点与 Registry 复验推荐版本切换、缓存和回退，两份归档均通过 `--check`。命令见[换机指南](./progress.md#复验升级部署和回退)。

本机按用例去重后同样通过 179 项。Base 预设中，document-view 首次初始化时连接超时，button 获取中性色板时 TLS 连接中断。分别重跑该用例和核心预设的安装组后通过。Radix 的 breadcrumb 重复安装时，同目录并行构建导致本地条目短暂不可用。构建完成后单项和完整标签预设组均通过。保留原测试、类型检查、阈值和断言。

## 两个应用的交接点

| Web 应用 | 旧版回退点 | 本地迁移分支头 | 锁定的 One 源码和快照 | 直接入口 / 去重文件 | 直接运行依赖 |
| --- | --- | --- | --- | ---: | ---: |
| [Douban](./stage-6.md) | `5a68873` | `aca3274` | `5c6bac5` · `0.1.0-preview.3` | 12 / 38 | 12 → 8 |
| [Biji](./stage-6-biji.md) | `d262f61` | `3e6efc1` | `d0ad7e8` · `0.1.0-preview.5` | 12 / 47 | 17 → 20 |

按业务源码的直接导入统计，两端合计用到 16 个不同的成品，共用 button、tree、breadcrumb、dialog、card、heatmap、stats 和 site-shell。每个入口按 Registry 的 `target` 映射到宿主文件，同路径内容必须一致。两套交付目录均与各自的快照逐字节匹配，无多余文件。

检查业务源码、样式、Web 清单及生效的锁文件，确认两端均已移除旧 Core、Editor、Stats、TagTree、Template 和 Base UI 依赖。来源注释和防止旧引用回流的测试仍保留。Biji 将编辑依赖改为显式声明，详见[依赖与锁文件基准](./migration-baseline.md#阶段-6-biji-web)。

## 生产页面复验

从两份本地 Git 备份恢复交接点，在独立目录冻结安装。另检出回退点，分别构建旧版和迁移版。用 Chromium 159 和 WebKit 27.2 运行桌面浅色、模拟触摸深色两种组合。业务接口采用本机固定响应。按 URL 保留重复请求，忽略并发顺序。

| 检查 | Douban | Biji |
| --- | --- | --- |
| 应用测试 | 两版各 18 项通过。交接版 lint 仍有 11 条警告 | Web 15 → 17 项，共享工作区各 6 项。契约、类型和两版构建通过。迁移版 peer 检查和 ESLint 无问题 |
| 同路径请求 | 5 个场景 × 4 组，20 组一致 | 4 个场景 × 4 组，16 组一致 |
| 实际加载的 JS + CSS，gzip 字节 | 219,533 → 193,762 | 个人 372,660 → 342,841，游客 365,660 → 328,941 |
| 额外覆盖 | 分面、评分、下载链接、分页重试、同步通知、跨断点抽屉与内层弹窗回焦 | 普通版与 WDF 版的会话隔离、游客权限、删除确认与回焦、503 后的草稿和重试 |

资源按实际请求逐文件 gzip 9 后求和。分包增加了资源请求，业务请求保持一致。Biji 两条路径都满足原有体积预算，Vite 仍提示存在大于 500 kB 的分包。选中标签行保留中性圆角底色，无左侧色条。桌面行高 40px，触控行高 44px。静态截图与动画、焦点和真实点击分别核对，不以截图代替操作检查。

## 用当前 One 复装

在干净的 `3b9173f` 克隆中生成并校验 `0.1.0-preview.6`，只在本机回环地址提供。与 Biji 使用的 `preview.5` 逐条比较，23 个条目的 JSON 内容一致。另取两份一次性应用副本，用官方 shadcn 4.24.1 一次传入各自的 12 个版本化条目 URL。

1. `add --dry-run` 后工作树仍干净。核对文件与锁定版本完全一致后，仅在一次性副本中使用 `--overwrite`。如有定制，先按[升级演练](./stage-6-biji.md#重建安装来源)查看差异，手工合并。
2. 重复普通 `add` 后两次 Git 差异相同，两端锁文件都没变。Biji 的 47 个文件没有变化。Douban 只变更 8 个已交付的 TSX 文件，38 个文件与新快照逐字节一致。
3. Douban 临时升级版通过 18 项测试、生产构建和 lint，11 条警告消失。再次运行完整浏览器对照，20 组请求与关键布局复验通过。JS 与 CSS 合计 194,220 字节，比交接版增加 458 字节。未将这次升级写入应用分支。
4. 对即时截图的局部差异做补测，等待字体和有限动画完成后再取样。Douban 交接版与临时升级版的分面截图中，三组完全一致，Chromium 桌面仅一个像素相差 1 级 RGB。Biji 对同一迁移构建复拍，四组菜单画面均一致。两次采样的选中行和菜单纵坐标与高度相同。

本轮日志、快照、截图与请求报告保存在本机 `test-results/stage-6/acceptance-3b9173f/`，不纳入版本控制。

## 回退和换机

两条 `migration/one-stage6` 分支分别属于各自的应用仓库。下表使用首次交接时的 `test-results/stage-6/douban.bundle` 和 `test-results/stage-6/biji.bundle`。换机恢复新版时使用[交接指南](./progress.md#阶段-6-交接)中的两份 `preview7.bundle` 备份。在仅有前置历史的新仓库中分别验证并导入，核对 Git 对象及分支头。重建的三个生产目录都与原迁移工作树逐字节一致。

| 备份所需前置 | 独立工作树的切换顺序 | 对照结果 |
| --- | --- | --- |
| Douban `5a68873` | `aca3274 → 5a68873 → aca3274` | 旧、新 `dist` 均与各自留样一致 |
| Biji `c829820` | `3e6efc1 → d262f61 → 3e6efc1` | 旧、新 `dist` 和 `output/biji-wdf` 均与各自留样一致 |

回退时一并恢复对应的应用源码、锁文件和共享代码，每次切换都冻结安装、测试、检查并重新构建。Biji 的备份含主线本机领先的 4 个提交，回退需保留这些提交。未提交的 Skyline 私有配置不在备份中，验收前后校验值相同。备份摘要和导入命令见 [Douban 恢复步骤](./stage-6.md#复验与回退)及 [Biji 恢复步骤](./stage-6-biji.md#回退演练和换机)。
