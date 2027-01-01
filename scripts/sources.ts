import assert from 'node:assert/strict'
import { readFileSync, realpathSync } from 'node:fs'
import { join, posix } from 'node:path'
import postcss from 'postcss'
import parseValue from 'postcss-value-parser'
import { ts } from 'ts-morph'

function moduleImports(file: string, text: string) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const imports: string[] = []
  function visit(node: ts.Node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) {
        imports.push(node.moduleSpecifier.text)
      }
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      const value = node.argument.literal
      if (ts.isStringLiteralLike(value)) imports.push(value.text)
    } else if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        const path = node.arguments[0]
        assert(path && ts.isStringLiteralLike(path), file + ' 动态导入必须使用字面量')
        imports.push(path.text)
      }
      assert(node.expression.getText(source) !== 'require', file + ' 只允许 ESM 引用')
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return imports
}

function styleImports(file: string, text: string) {
  const css = postcss.parse(text, { from: file })
  const imports: string[] = []
  css.walkAtRules('import', (rule) => {
    const first = parseValue(rule.params).nodes[0]
    if (first?.type === 'string') imports.push(first.value)
    else {
      assert(first?.type === 'function' && first.value === 'url', file + ' 不支持该 CSS 导入')
      imports.push(
        parseValue
          .stringify(first.nodes)
          .trim()
          .replace(/^['"]|['"]$/g, ''),
      )
    }
  })
  css.walkDecls((declaration) => {
    assert(!['composes', 'compose-with'].includes(declaration.prop), file + ' 请在组件中组合类名')
    parseValue(declaration.value).walk((node) => {
      if (node.type !== 'function' || node.value !== 'url') return
      const url = parseValue
        .stringify(node.nodes)
        .trim()
        .replace(/^['"]|['"]$/g, '')
      if (!url.startsWith('#') && !url.startsWith('data:')) imports.push(url)
    })
  })
  return imports
}

export function checkImports(root: string, entry: string, files: Set<string>, packages: Set<string>) {
  const seen = new Set<string>()
  const active = new Set<string>()
  const used = new Set<string>()

  function visit(file: string) {
    assert(!active.has(file), '循环引用 ' + file)
    if (seen.has(file)) return
    active.add(file)
    const path = join(root, file)
    assert.equal(realpathSync(path), path, '不允许符号链接 ' + file)
    const text = readFileSync(path, 'utf8')
    const isCss = file.endsWith('.css')
    const refs = isCss ? styleImports(file, text) : /\.tsx?$/.test(file) ? moduleImports(file, text) : []
    for (const specifier of refs) {
      if (isCss || specifier.startsWith('.')) {
        const local = posix.join(posix.dirname(file), specifier)
        const resolved = [local, local + '.ts', local + '.tsx'].find((candidate) => files.has(candidate))
        assert(resolved, file + ' 缺少本地文件或越界引用 ' + specifier)
        if (resolved !== entry && !resolved.includes('/_internal/')) {
          const style = file.replace(/\.tsx$/, '.module.css')
          assert(
            resolved === style ||
              resolved === entry.replace(/\.tsx$/, '.module.css') ||
              (resolved.endsWith('.tsx') && !file.includes('/_internal/')),
            '禁止直接引用其他成品的样式或从私有模块导入成品 ' + specifier,
          )
        }
        visit(resolved)
      } else {
        const dependency = specifier
          .split('/')
          .slice(0, specifier.startsWith('@') ? 2 : 1)
          .join('/')
        if (dependency === 'react' || dependency === 'react-dom') continue
        assert(packages.has(dependency), file + ' 未声明依赖 ' + dependency)
        used.add(dependency)
      }
    }
    active.delete(file)
    seen.add(file)
  }
  visit(entry)
  assert.deepEqual(seen, files, entry + ' 存在未引用的文件')
  assert.deepEqual(used, packages, entry + ' 存在未使用的依赖')
}
