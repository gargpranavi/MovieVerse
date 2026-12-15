const GENRE_ALIASES = {
  Action: ['Action', 'Action & Adventure'],
  'Science-Fiction': ['Science-Fiction', 'Sci-Fi', 'Science Fiction', 'Sci-Fi & Fantasy'],
}

function extractGenres(item) {
  if (Array.isArray(item?.genres)) return item.genres
  if (Array.isArray(item?.genre)) return item.genre
  if (typeof item?.genre === 'string' && item.genre.trim()) return [item.genre]
  return null
}

function isAnimeRecord(item) {
  return Boolean(
    item?.malId != null ||
      item?.source === 'jikan' ||
      item?.source === 'animeApi' ||
      item?.mediaType === 'anime'
  )
}

export function getItemRating(item) {
  const raw = item?.rating?.average ?? item?.rating ?? 0
  const num = Number(raw)
  return Number.isFinite(num) ? num : 0
}

export function getItemYear(item) {
  return parseInt(item?.year ?? item?.premiered ?? '', 10) || 0
}

export const SORT_COMPARATORS = {
  rating: (a, b) => getItemRating(b) - getItemRating(a),
  release_date: (a, b) => getItemYear(b) - getItemYear(a),
}

export function matchesGenre(item, selectedGenre) {
  if (selectedGenre === 'all') return true

  if (selectedGenre === 'Animation' && isAnimeRecord(item)) {
    return true
  }

  const genres = extractGenres(item)
  if (!genres) return false

  if (selectedGenre === 'Animation') {
    return genres.some(
      (g) => typeof g === 'string' && (g === 'Animation' || g.toLowerCase().includes('anim'))
    )
  }

  const accepted = GENRE_ALIASES[selectedGenre]
  return accepted ? genres.some((g) => accepted.includes(g)) : genres.includes(selectedGenre)
}

export function filterAndSortItems(items = [], { genre = 'all', sortBy = 'default' } = {}) {
  if (!Array.isArray(items)) return []

  const filtered =
    genre === 'all' ? items : items.filter((item) => matchesGenre(item, genre))

  const compare = SORT_COMPARATORS[sortBy]
  return compare ? [...filtered].sort(compare) : filtered
}

export function dedupeItemsById(items = []) {
  const seen = new Set()
  const unique = []
  for (const item of items) {
    if (!item || item.id == null) continue
    const key = String(item.id)
    if (!seen.has(key)) {
      seen.add(key)
      unique.push(item)
    }
  }
  return unique
}
