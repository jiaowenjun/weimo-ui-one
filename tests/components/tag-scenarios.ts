// Synthetic fixtures for the public TagTree contract tests.
// Deliberately include identical labels on different paths and distinguish zero from missing.
export const noteTags = [
  { tag: '写作', children: [{ tag: '写作/日记', itemCount: 0 }] },
  { tag: '阅读', children: [{ tag: '阅读/日记', itemCount: 3 }] },
  { tag: '未标签', itemCount: 1, menuEnabled: false },
] as const

// The second node is a direct child, despite its four path segments.
export const catalogFacets = [
  {
    tag: 'book',
    label: '图书',
    children: [{ tag: 'book/year/2020/fiction', label: '小说', itemCount: 12 }],
  },
] as const

const [parent] = noteTags
export const expansionCases = {
  controlled: {
    input: { expandedTags: [], selectedTag: null },
    action: '展开 写作',
    expected: { events: [['expand', [parent.tag]]], expanded: false },
  },
  held: {
    input: { expandedTags: [], selectedTag: parent.children[0].tag },
    action: '收起 写作',
    expected: { events: [], expanded: true },
  },
} as const
