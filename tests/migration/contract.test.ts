import assert from 'node:assert/strict'
import { test } from 'node:test'
import { expansionCases } from '../components/tag-scenarios.ts'
import observed from './golden/observed.json' with { type: 'json' }
import versions from './golden/versions.json' with { type: 'json' }

test('旧版反例 · 未确认的展开和受保护的祖先都必须被新契约拒绝', () => {
  for (const baseline of Object.values(observed)) {
    for (const origin of ['biji', 'douban', 'tagtree'] as const) {
      const version =
        origin === 'tagtree'
          ? versions.packages.tagtree
          : versions.apps[origin].versions['weimo-ui-tagtree']
      for (const name of ['controlled', 'held'] as const) {
        const actual = baseline.tree[origin][name]
        const { expected } = expansionCases[name]
        assert.deepEqual(
          actual,
          { events: [['expand', ['写作']]], expanded: true },
          version + ' 的原始观察已改变',
        )
        assert.throws(() => assert.deepEqual(actual, expected), assert.AssertionError)
        if (name === 'controlled') {
          assert.deepEqual(actual.events, expected.events)
          assert.notEqual(actual.expanded, expected.expanded)
        } else {
          assert.equal(actual.expanded, expected.expanded)
          assert.notDeepEqual(actual.events, expected.events)
        }
      }
    }
  }
})
