import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { readRegistry } from '../../scripts/registry.ts'
import { cli } from '../../scripts/build-registry.ts'
import { put } from './fixture.ts'

export type Profile = 'minimal' | 'base' | 'radix'

export async function run(cwd: string, command: string, ...args: string[]) {
  const env = { ...process.env }
  // Isolate npm and the host compiler from pnpm's script environment.
  for (const key of [
    'NODE_PATH',
    'npm_execpath',
    'npm_config_user_agent',
    'npm_package_json',
    'INIT_CWD',
  ]) {
    delete env[key]
  }
  // Vite preview sets NODE_ENV=production in the test runner. Hosts need their dev tools.
  delete env.NODE_ENV
  try {
    const { stdout, stderr } = await promisify(execFile)(command, args, {
      cwd,
      timeout: 180_000,
      env: {
        ...env,
        CI: 'true',
        npm_config_ignore_scripts: 'true',
        npm_config_prefer_offline: 'true',
        npm_config_audit: 'false',
        npm_config_fund: 'false',
        npm_config_fetch_retries: '1',
      },
    })
    return stdout + stderr
  } catch (error) {
    throw new Error(command + ' ' + args.join(' ') + ' failed in ' + cwd, { cause: error })
  }
}

export function shadcn(root: string, ...args: string[]) {
  return run(root, process.execPath, cli, ...args)
}

export async function createHost(root: string, profile: Profile, url: string) {
  const preset = profile !== 'minimal'
  const components = preset ? 'components' : 'parts'
  put(root, 'package.json', {
    name: 'weimo-consumer',
    private: true,
    type: 'module',
    dependencies: {
      react: '19.3.1',
      'react-dom': '19.3.1',
      ...(preset && { tailwindcss: '4.3.5', '@tailwindcss/vite': '4.3.5' }),
    },
    devDependencies: {
      vite: '8.4.6',
      typescript: profile === 'base' ? '6.0.3' : '7.1.2',
      '@types/react': '19.3.4',
      '@types/react-dom': '19.3.0',
    },
  })
  put(root, 'tsconfig.json', {
    compilerOptions: {
      target: 'ES2023',
      module: 'ESNext',
      moduleResolution: 'bundler',
      jsx: 'react-jsx',
      types: ['vite/client'],
      paths: { '@/*': ['./src/*'] },
      noEmit: true,
      strict: true,
      noUncheckedIndexedAccess: true,
      exactOptionalPropertyTypes: true,
      verbatimModuleSyntax: true,
      skipLibCheck: true,
    },
    include: ['src'],
  })
  put(
    root,
    'vite.config.mjs',
    [
      'import { fileURLToPath } from "node:url"',
      preset ? 'import tailwind from "@tailwindcss/vite"' : '',
      'export default {plugins: [' + (preset ? 'tailwind()' : '') + '],',
      'resolve: {alias: {"@": fileURLToPath(new URL("./src", import.meta.url))}}}',
    ].join('\n'),
  )
  put(root, 'index.html', '<main id="root"></main><script type="module" src="/src/main.tsx"></script>')
  put(root, 'src/main.tsx', 'import "./index.css"\n')
  put(root, 'src/index.css', preset ? '@import "tailwindcss";\n' : '')
  await run(root, 'npm', 'install', '--include=dev')
  if (preset) {
    await shadcn(root, 'init', '--template', 'vite', '--base', profile, '--preset', 'nova', '-y')
  } else {
    put(root, 'components.json', {
      style: 'base-nova',
      rsc: false,
      tsx: true,
      tailwind: { config: '', css: 'src/index.css', baseColor: 'neutral', cssVariables: true },
      aliases: { components: '@/parts', utils: '@/lib/utils' },
    })
    put(
      root,
      'src/parts/ui/button.tsx',
      'export function Button({children}: {children: string}){return <button>{children}</button>}\n',
    )
  }
  const config = JSON.parse(readFileSync(join(root, 'components.json'), 'utf8'))
  config.registries = { ...config.registries, '@weimo': url + '/r/{name}.json' }
  put(root, 'components.json', config)
  return components
}

function digest(path: string) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

export function sourceSnapshot(root: string) {
  const snapshot = new Map<string, string>()
  function collect(relative = '') {
    for (const file of readdirSync(join(root, relative), { withFileTypes: true })) {
      const path = join(relative, file.name)
      if (['node_modules', 'dist', 'package.json', 'package-lock.json'].includes(path)) continue
      if (file.isDirectory()) collect(path)
      else snapshot.set(path, digest(join(root, path)))
    }
  }
  collect()
  return snapshot
}

export function dependencies(root: string): Record<string, string> {
  return JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).dependencies
}

export function checkInstallation(
  root: string,
  source: string,
  components: string,
  previous: Map<string, string>,
  ...names: string[]
) {
  const expected = new Map(previous)
  const items = readRegistry(source).items
  for (const name of names) {
    const item = items.find((entry) => entry.name === name)
    assert(item?.files)
    for (const file of item.files) {
      const relative = file.path.slice('registry/weimo/'.length)
      expected.set(join('src', components, 'weimo', relative), digest(join(source, file.path)))
    }
  }
  assert.deepEqual(sourceSnapshot(root), expected, '宿主文件被改写、组件内容或安装位置不符')
}

export function packageSnapshot(root: string) {
  return ['package.json', 'package-lock.json'].map((file) => digest(join(root, file)))
}

export async function bundle(root: string, components: string, example = '') {
  put(
    root,
    'src/main.tsx',
    [
      'import "./index.css"',
      'import { createRoot } from "react-dom/client"',
      'import { Button as HostButton } from "@/' + components + '/ui/button"',
      example,
      'createRoot(document.getElementById("root")!).render(<><HostButton>宿主按钮</HostButton>' +
        (example ? '<Example/>' : '') +
        '</>)',
    ].join('\n'),
  )
  await run(root, join(root, 'node_modules/.bin/tsc'), '--noEmit')
  await run(root, join(root, 'node_modules/.bin/vite'), 'build')
  const assets = join(root, 'dist/assets')
  const gzip = (ext: string) =>
    readdirSync(assets)
      .filter((f) => f.endsWith(ext))
      .reduce((sum, file) => sum + gzipSync(readFileSync(join(assets, file)), { level: 9 }).length, 0)
  return { jsGzip: gzip('.js'), cssGzip: gzip('.css') }
}
