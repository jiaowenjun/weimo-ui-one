import {
  appendFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { TestContext } from 'node:test'

export function temporaryDirectory(t: TestContext) {
  const path = mkdtempSync(join(tmpdir(), 'weimo-test-'))
  t.after(() => rmSync(path, { recursive: true, force: true }))
  return path
}

export function put(root: string, file: string, contents: string | object) {
  const path = join(root, file)
  mkdirSync(resolve(path, '..'), { recursive: true })
  writeFileSync(path, typeof contents === 'string' ? contents : JSON.stringify(contents, null, 2))
}

// This project is constructed outside the workspace. No sample is added to registry.json.
export function makeFixture(t: TestContext) {
  const root = temporaryDirectory(t)
  const base = join(root, 'registry/weimo')
  const code = (name: string) => `import { useState } from "react"
import clsx from "clsx"
import { next } from "./_internal/next"
import "./_internal/theme.css"
import styles from "./${name}.module.css"

export function DeliveryProbe() {
  const [count, setCount] = useState(0)
  return <button type="button" data-wm-ui="" className={clsx(styles.control)}
    onClick={() => setCount(next)}>计数 {count}</button>
}
`
  put(base, '_internal/next.ts', 'export const next = (n: number) => n + 1\n')
  cpSync(resolve('registry/weimo/_internal/theme.css'), join(base, '_internal/theme.css'))
  function item(name: string) {
    put(base, name + '.tsx', code(name))
    put(
      base,
      name + '.module.css',
      '.control { background: var(--wm-action); color: var(--wm-on-action); }\n',
    )
    const paths = [name + '.tsx', name + '.module.css', '_internal/next.ts', '_internal/theme.css']
    return {
      name,
      type: 'registry:component',
      dependencies: ['clsx@2.1.1'],
      files: paths.map((file, index) => ({
        path: 'registry/weimo/' + file,
        type: index === 0 ? 'registry:component' : 'registry:file',
        target: '@components/weimo/' + file,
      })),
    }
  }
  const probe = item('delivery-probe')
  const retired = item('retired')
  function publish(...items: (typeof probe)[]) {
    put(root, 'registry.json', { name: 'weimo-test', homepage: 'https://example.invalid', items })
  }
  function prepend(file: string, code: string) {
    put(base, file, code + '\n' + readFileSync(join(base, file), 'utf8'))
  }
  publish(probe)
  return { root, probe, retired, publish, prepend }
}

export function previousSource(t: TestContext) {
  const previous = temporaryDirectory(t)
  const source = process.env.WEIMO_PREVIOUS
  for (const path of ['registry', 'registry.json']) {
    cpSync(join(source ?? '.', path), join(previous, path), { recursive: true })
  }
  // A shallow checkout can still exercise a distinct, compatible earlier implementation.
  if (!source) {
    appendFileSync(join(previous, 'registry/weimo/tree.module.css'), '\n/* previous preview */\n')
    appendFileSync(join(previous, 'registry/weimo/button.tsx'), '\n// previous preview\n')
  }
  return previous
}
