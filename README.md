# weimo-ui-one

选择一个组件，用 shadcn 把它的源码、样式和必要依赖装进自己的 React 项目。安装后可直接修改源码，无需安装 Weimo 整库。

**仅通过 shadcn Registry 按需分发。** 项目处于设计和原型验证阶段，尚无正式发布的组件。首批计划提供 `button` 和标签导航 `tree`。发布后用户只选择能独立完成任务的成品，内部实现和主题随组件安装。

目标环境为 React 19、TypeScript 和 Vite 客户端应用，可使用 CSS Modules。已有 shadcn 项目可保留自己的组件、主题和底层预设。无 Tailwind 的项目也可接入，需先配置路径别名和 `components.json`。见[安装配置与升级](./docs/registry-delivery.md)。

## 品牌主题

[打开交互预览](./docs/theme-preview.html) · [样式系统与换肤指南](./docs/style-system.md)

橙蓝组合用橙色强调主操作，蓝色标记当前标签和焦点。可以切换单色橙、单色蓝，或自定义两种颜色。整站可在 `html` 上设 `data-wm-brand="orange-blue"` 和 `data-wm-mode="auto"` 跟随系统明暗变化。局部换肤时将弹层挂在同一个品牌区域。

[![橙蓝品牌主题预览](./docs/theme-preview.png)](./docs/theme-preview.html)

## 使用示例

以下为发布后的目标用法。配置 `@weimo` 来源后，安装层级标签导航只需一条命令。

```bash
npx shadcn add @weimo/tree
```

```tsx
import { TagTree } from "@/components/weimo/tree"

export function NoteTags() {
  return (
    <TagTree
      label="笔记标签"
      nodes={[
        {
          tag: "写作",
          itemCount: 14,
          children: [
            { tag: "写作/日记", itemCount: 9 },
            { tag: "写作/读书", itemCount: 5 },
          ],
        },
        { tag: "未标签", itemCount: 0, menuEnabled: false },
      ]}
      defaultSelectedTag="写作/日记"
      onSelect={(tag) => console.log(tag)}
    />
  )
}
```

`tree` 提供的是 `weimo-ui-tagtree` 的标签导航体验。选中「日记」后会自动展开「写作」，应用收到完整标签 `写作/日记`。默认用于导航，提供 `onMenuAction` 后可对标签执行重命名和删除。行、折叠箭头、菜单和样式随组件安装。

按钮单装不新增运行包。`tree` 将安装菜单依赖，纯导航场景计划按需加载菜单代码。需要展示当前标签路径时，后续可独立选择 `breadcrumb`，两者通过完整标签值联动。

## 项目文档

- [组件清单](./docs/component-inventory.md)列出 23 个候选成品与验收场景。
- [分步实施计划](./docs/implementation-plan.md)列出首批工作、后续顺序与发布条件。
- [技术选型与实测](./docs/technology-decision.md)记录原语取舍、三类宿主实装和菜单加载成本。
- [源码架构与接口](./docs/source-architecture.md)说明依赖方向、按钮及标签树行为。
- [样式系统](./docs/style-system.md)说明橙蓝、单色、自定义品牌与弹层继承。
- [按需安装与发布](./docs/registry-delivery.md)提供配置、条目清单、安装验收和升级步骤。
- [调研报告](./docs/component-library-research.md)对比 shadcn/ui、coss ui 和 Dice UI 的实践，附[复验说明](./docs/research/README.md)。
