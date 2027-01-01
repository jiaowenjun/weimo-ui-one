import type { ReactNode } from 'react'

/* Adapted from weimo-ui-tagtree 0.5.3, tag-tree-model.ts and use-tag-tree.ts.
MIT License

Copyright (c) 2025 jiaowenjun

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

export type TagNode = {
  tag: string
  label?: string
  icon?: ReactNode
  itemCount?: number
  children?: readonly TagNode[]
  menuEnabled?: boolean
}

type Entry = { parent: string | null; position: string }

export function indexTags(nodes: readonly TagNode[]) {
  const index = new Map<string, Entry>()
  function visit(level: readonly TagNode[], parent: string | null, path: string) {
    level.forEach(({ tag, children }, i) => {
      const position = path + '[' + i + ']'
      if (!tag.trim()) throw new Error(position + '.tag 不能为空')
      const other = index.get(tag)
      if (other) throw new Error('重复标签 ' + tag + '，位于 ' + other.position + ' 和 ' + position)
      index.set(tag, { parent, position })
      if (children) visit(children, tag, position + '.children')
    })
  }
  visit(nodes, null, 'nodes')
  return index
}

export function ancestors(index: ReadonlyMap<string, Entry>, tag: string | null) {
  const result = new Set<string>()
  let parent = tag && index.get(tag)?.parent
  while (parent) {
    result.add(parent)
    parent = index.get(parent)?.parent
  }
  return result
}

export function treeState(
  index: ReadonlyMap<string, Entry>,
  selected: string | null,
  expanded: readonly string[],
  accordion = true,
) {
  const held = ancestors(index, selected)
  const explicit = new Set(expanded)
  const isOpen = (tag: string) => held.has(tag) || explicit.has(tag)

  // Return a request, never a speculative visible state. Unknown tags can be temporarily absent.
  function request({ tag, children }: TagNode, action: 'toggle' | 'select') {
    if (!children?.length || held.has(tag)) return
    if (isOpen(tag)) {
      if (action === 'select' && tag !== selected) return
      return [...explicit].filter((value) => value !== tag)
    }
    const parent = index.get(tag)?.parent
    const next = [...explicit].filter((value) => !accordion || index.get(value)?.parent !== parent)
    return [...next, tag]
  }

  return { held, isOpen, request }
}
