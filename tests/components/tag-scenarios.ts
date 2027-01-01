// Synthetic fixtures for the upcoming public TagTree contract tests.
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
