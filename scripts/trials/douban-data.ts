export function fixture(url: URL) {
  const category = url.searchParams.get('category')
  const common = { user: 'trial', category, status: 'collect' }
  switch (url.pathname.split('/').at(-1)) {
    case 'profile':
      return { uid: 'trial', username: '试接用户', avatar: '' }
    case 'cache-version':
      return { movie: '1', book: '1', music: '1', all: '1', stats: '1', profile: '1' }
    case 'stats':
      return { ...common, totals: { movie: 2, book: 2, music: 2 }, daily_counts: [] }
    case 'marks':
      return {
        ...common,
        total: 0,
        page: 1,
        page_size: 20,
        items: [],
        fresh: true,
        cached_at: '2026-12-31T00:00:00Z',
      }
    case 'subject-dims':
      return {
        ...common,
        total: 2,
        items: [1, 2].map((id) => ({
          id: String(id),
          date: '2026-12-30',
          my_rating: 5,
          dims: {
            genres: [category === 'movie' ? '剧情' : '流行'],
            countries: ['中国'],
            press: ['文艺'],
            year: 2021,
          },
        })),
      }
    default:
      throw Error(url.pathname)
  }
}
