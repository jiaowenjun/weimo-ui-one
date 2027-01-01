import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readdir, rename, rm } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { checkOutput, readRegistry } from './registry.ts'

export const cli = fileURLToPath(import.meta.resolve('shadcn'))

export async function compileRegistry(root: string, staging: string) {
  const registry = readRegistry(root)
  assert.deepEqual(await readdir(staging), [], 'Registry 必须在空目录中构建')
  await promisify(execFile)(process.execPath, [cli, 'build', '--output', staging], { cwd: root })
  checkOutput(root, staging, registry)
  return registry
}

export async function buildRegistry(root: string) {
  const output = resolve(root, 'dist/r')
  await mkdir(dirname(output), { recursive: true })
  const staging = await mkdtemp(join(dirname(output), '.registry-'))
  try {
    await compileRegistry(root, staging)
    await rm(output, { force: true, recursive: true })
    await rename(staging, output)
    return output
  } finally {
    await rm(staging, { force: true, recursive: true })
  }
}

if (import.meta.main) {
  const root = resolve(import.meta.dirname, '..')
  if (process.argv.includes('--check')) checkOutput(root, join(root, 'dist/r'))
  else await buildRegistry(root)
  console.log('Registry 校验通过 · dist/r')
}
