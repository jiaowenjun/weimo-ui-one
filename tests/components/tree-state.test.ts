import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ancestors, indexTags, treeState } from '../../registry/weimo/_internal/tree-state.ts'
import { catalogFacets, noteTags } from './tag-scenarios.ts'

const [writing, reading] = noteTags
const deep = { tag: '写作/日记', children: [{ tag: '写作/日记/春天' }] }
const next = { tag: '写作/随笔', children: [{ tag: '另一个值' }] }
const tags = [{ tag: '写作', children: [deep, next] }, reading]
const index = indexTags(tags)

test('只按 children 索引父子关系，重复值给出两个位置', () => {
  assert.deepEqual([...ancestors(indexTags(catalogFacets), 'book/year/2020/fiction')], ['book'])
  assert.deepEqual([...ancestors(indexTags(noteTags), '阅读/日记')], ['阅读'])
  assert.throws(() => indexTags([...tags, deep]), /写作\/日记.*nodes\[0\].children\[0\].*nodes\[2\]/)
  assert.throws(() => indexTags([{ tag: '   ' }]), /nodes\[0\].tag/)
})

test('激活父项、重复选择、箭头与叶子各自的展开请求', () => {
  for (const [selected, open, expected] of [
    [null, false, ['写作']],
    [null, true, undefined],
    ['写作', true, []],
    ['写作', false, ['写作']],
  ] as const) {
    const state = treeState(index, selected, open ? ['写作'] : [])
    assert.deepEqual(state.request(writing, 'select'), expected)
    assert.deepEqual(state.request(writing, 'toggle'), open ? [] : ['写作'])
    assert.equal(state.request(reading.children[0], 'select'), undefined)
    assert.equal(state.isOpen('写作'), open)
  }
})

test('同级互斥保留后代和暂缺值，取消互斥可并行展开', () => {
  const expanded = Object.freeze(['写作', deep.tag, '暂缺'])
  assert.deepEqual(treeState(index, null, expanded).request(next, 'toggle'), ['写作', '暂缺', next.tag])
  const close = treeState(index, null, expanded).request(reading, 'select')!
  assert.deepEqual(close, [deep.tag, '暂缺', '阅读'])
  const reopen = treeState(index, null, close).request(writing, 'toggle')!
  assert.deepEqual(reopen, [deep.tag, '暂缺', '写作'])
  assert(treeState(index, null, reopen).isOpen(deep.tag))
  assert.deepEqual(treeState(index, null, expanded, false).request(reading, 'toggle'), [
    ...expanded,
    '阅读',
  ])
})

test('祖先保护高于互斥，不泄漏到回调，暂时缺失及清空时解除', () => {
  const selected = '写作/日记/春天'
  const state = treeState(index, selected, ['写作'])
  assert.deepEqual([...state.held], [deep.tag, '写作'])
  assert.equal(state.request(writing, 'toggle'), undefined)
  assert.equal(state.request(deep, 'toggle'), undefined)
  const explicit = state.request(reading, 'toggle')!
  assert.deepEqual(explicit, ['阅读'])
  assert(!treeState(indexTags(noteTags), selected, explicit).isOpen('写作'))
  assert(treeState(index, selected, explicit).isOpen('写作'))
  assert(!treeState(index, null, explicit).isOpen('写作'))
})
