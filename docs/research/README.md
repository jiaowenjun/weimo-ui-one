# 调研数据与复验

[返回调研报告](../component-library-research.md)

本地源码放在与 `weimo-ui-one` 同级的 `reference/shadcn-2026-12-31/`。本次只提交调研报告和复验说明。表中的源码仓库、下列 JSON 数据及脚本均为本地材料，自动复验命令需要这些材料。

| 本地目录 | 上游仓库 | 调研提交 |
| --- | --- | --- |
| `shadcn-ui` | [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | [`00d00f6a6c64c5854dcfa5be1351d9f00c57383c`](https://github.com/shadcn-ui/ui/tree/00d00f6a6c64c5854dcfa5be1351d9f00c57383c) |
| `coss-ui` | [cosscom/ui](https://github.com/cosscom/ui) | [`aede69db2617f2db280be19bc2628630eafe0517`](https://github.com/cosscom/ui/tree/aede69db2617f2db280be19bc2628630eafe0517) |
| `dice-ui` | [sadmann7/diceui](https://github.com/sadmann7/diceui) | [`d52f1976760f5df2eaf1d84dbedae653343bd0af`](https://github.com/sadmann7/diceui/tree/d52f1976760f5df2eaf1d84dbedae653343bd0af) |

GitHub PR 查询条件为 `repo:<上游仓库> is:pr is:merged merged:2026-12-02..2026-12-31`，按作者账号类型分组。

| 文件 | 记录内容 |
| --- | --- |
| `snapshots.json` | GitHub 仓库元数据、固定提交、采样时间、合并 PR 查询与按账号类型分组的编号 |
| `inventory.json` | 分底层的 UI 名称及交集、coss 索引与文件差异。`tests` 只统计文件名以 test 或 spec 结尾的测试文件，不能换算为覆盖率 |
| `payloads.json` | 单项 URL、下载时间、原始响应字节数与 SHA-256、依赖、CSS 变量分组和文件摘要。包含额外获取的 coss Spinner |
| `experiments.json` | `resolution` 为预演和第一次边界实验。`hostChecks` 为四个独立宿主的精简环境诊断、补齐的直接依赖与验证退出码。日志中的随机端口已替换 |
| `initialized.json` | 直接访问官方 Registry 的完整初始化对照组。coss 首次编译使用了原按钮，须查看 `disposableRetry` 中的重试记录与最终文件指纹 |
| `boundaries.json` | 独立重跑的构建产物和双向重复安装结果。`_row.tsx` 为实验专用文件 |

## 固定版本的源码统计

在有 `docs/research/inventory.cjs` 和统计数据的本地工作区，从 `weimo-ui-one` 根目录运行。需 Git、Node 22 或更新版本和 npm。示例将用于解析 TypeScript 的编译器放在临时目录，避免改动项目依赖。统计脚本读取源文件的 AST 和已提交的 JSON，不执行上游构建脚本。

```sh
study="$PWD/docs/research"
tmpdir="$(mktemp -d)"
npm install --prefix "$tmpdir" --ignore-scripts --no-audit --no-fund typescript@5.9.3
(
  cd ../reference/shadcn-2026-12-31 || exit 1
  NODE_PATH="$tmpdir/node_modules" node "$study/inventory.cjs" > "$tmpdir/inventory.json"
)
diff -u "$study/inventory.json" "$tmpdir/inventory.json"
```

如需独立检查上游源码，可在一个空目录中为上表的三个仓库分别执行以下命令。`name`、`url`、`sha` 分别取上表中的本地目录名、仓库链接和调研提交。

```sh
git init "$name"
git -C "$name" remote add origin "$url"
git -C "$name" fetch --depth=1 origin "$sha"
git -C "$name" checkout --detach FETCH_HEAD
```

## 实验 A 与 B 的条件

1. 对 `payloads.json` 每个 `url` 执行 GET，将字节原样存为 `<键名>.json`，先核对哈希。内容变化时保留新日期，避免与旧结果混用。用仅绑定到 `127.0.0.1` 的临时静态服务提供 JSON。
2. 在临时目录创建互相独立的 Vite 宿主。React 和 react-dom 19.3.1，Vite 8.4.6，TypeScript 7.1.2，`@types/react` 19.3.4 和 `@types/react-dom` 19.3.0。使用 `moduleResolution: bundler`、`jsx: react-jsx`、`strict`、`skipLibCheck` 和 `@/*` 到 `./src/*` 的别名。开启 `npm_config_ignore_scripts=true`。
3. 精简组参照 `check-boundaries.py` 中的 `client` 设置 `components.json`，用空白 `src/index.css`，将 `@coss` 映射到本地 `/coss-{name}.json`。预演统一用 `radix-nova`，实际安装 shadcn Base Button 时用 `base-nova`。四个条目的键见 `hostChecks`。
4. 在各自宿主执行 `npx --yes shadcn@4.24.1 add "$url" --dry-run -y` 和去掉 `--dry-run` 的命令，`url` 指向本地样本。即使安装命令中止，也检查已写文件并记录 `tsc --noEmit` 结果。实验 B 不使用真实应用目录。
5. 补齐组使用 `after.directVersions` 的模块，在 Vite 启用 `@tailwindcss/vite` 并配置 `@` 别名。CSS 导入 Tailwind 并设置 `@theme inline`、`:root` 和 `.dark`。coss 在准备 CSS 后重试安装，另以 `export { cn } from "cn"` 提供 `src/lib/utils.ts`。在入口导入 CSS、用 `import * as ui` 引入样本并打印 `Object.keys(ui)`，运行 `tsc --noEmit` 与 `vite build`。

交叉验证另外使用四个新的临时 Vite 宿主，预装 `initial` 中列出的依赖并配置 Tailwind Vite 插件、`@` 别名和 `@import "tailwindcss"`。不手工创建 `components.json`。在每组目录运行 `npx --yes shadcn@4.24.1 init --template vite --base "$base" --preset nova -y` 后再执行 `npx --yes shadcn@4.24.1 add "$item" -y`。`base` 和 `item` 均来自 `initialized.json`。对比生成文件内容，入口显式引入目标模块。coss 只在可丢弃的重试目录中授权覆盖样例按钮，不在已有应用执行强制覆盖。

这些记录支持复核测试方法和直接依赖。未封存整个 npm 镜像、传递依赖和上游网站，不能保证将来重跑得到完全相同的输出。

## 实验 C 的自动复验

本地工作区需有 `docs/research/check-boundaries.py` 和 `registry/weimo/_internal/theme.css`。在 `weimo-ui-one` 根目录运行，需要 Python 3、Node 与 npm。脚本仅向新建的临时目录写测试宿主和产物，使用本地回环地址。默认通过 npx 运行指定版本的官方 CLI，也可将 `SHADCN_CLI` 设为本机 `shadcn/dist/index.js` 的绝对路径。

```sh
python3 docs/research/check-boundaries.py
```

脚本会验证独立内部条目可解析、原地重建残留、清空输出后不可解析、两种安装顺序内容相同、主题与本地源文件字节一致、宿主全局 CSS 未变。项目主题演进会改变哈希，比较时以同次执行的 `themeSourceHash` 为准。升级 CLI 后若实验不再复现旧行为，应重新评估结论。
