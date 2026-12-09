/**
 * MovieVerse – api.js
 * Shared JSON Server REST API helper and Watchlist/Watched CRUD services.
 */

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'
).replace(/\/$/, '')

/**
 * Perform an HTTP request against the local JSON Server API.
 * Throws a user-friendly Error on network failure or non-2xx responses.
 */
export async function apiRequest(endpoint, options = {}) {
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`
  const url = `${API_BASE_URL}${path}`

  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  }

  let response
  try {
    response = await fetch(url, {
      ...options,
      headers,
    })
  } catch {
    throw new Error(
      `Unable to reach JSON Server at ${API_BASE_URL}. Make sure it is running (npm run server).`
    )
  }

  if (!response.ok) {
    let message = `Request failed (${response.status} ${response.statusText})`
    try {
      const errorBody = await response.json()
      if (errorBody?.message) message = errorBody.message
    } catch {
      // keep default HTTP status message
    }
    throw new Error(message)
  }

  if (response.status === 204) return null

  const text = await response.text()
  return text ? JSON.parse(text) : null
}

/** Convenience HTTP helpers shared across modules. */
export const api = {
  get: (endpoint, options) => apiRequest(endpoint, { ...options, method: 'GET' }),
  post: (endpoint, data, options) =>
    apiRequest(endpoint, {
      ...options,
      method: 'POST',
      body: JSON.stringify(data),
    }),
  patch: (endpoint, data, options) =>
    apiRequest(endpoint, {
      ...options,
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  put: (endpoint, data, options) =>
    apiRequest(endpoint, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  delete: (endpoint, options) => apiRequest(endpoint, { ...options, method: 'DELETE' }),
}

/** Read-only helper to resolve movieId references against db.json /movies. */
export function fetchCatalogMovies() {
  return api.get('/movies')
}

// ── Users Sync (/users) ───────────────────────────────────────────────────────

/**
 * Sync a local or Google OAuth user into db.json /users (creates or updates by email).
 */
export async function syncUserToDb({ id, name, email, authProvider = 'local' }) {
  if (!email) return null
  const normalizedEmail = email.toLowerCase().trim()
  const existing = await api.get(`/users?email=${encodeURIComponent(normalizedEmail)}`)

  if (Array.isArray(existing) && existing.length > 0) {
    return api.patch(`/users/${encodeURIComponent(existing[0].id)}`, {
      name: name || existing[0].name,
      email: normalizedEmail,
      authProvider,
    })
  }

  return api.post('/users', {
    id: id ? String(id) : `u-${Date.now()}`,
    name: name || normalizedEmail.split('@')[0],
    email: normalizedEmail,
    authProvider,
  })
}

// ── Watchlist CRUD (/watchlist) ───────────────────────────────────────────────

/** Fetch all watchlist records for a user. */
export function fetchWatchlist(userId) {
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : ''
  return api.get(`/watchlist${query}`)
}

/** Create a watchlist record in db.json. */
export function addWatchlistItem({ userId, movieId, addedAt, movie }) {
  const payload = {
    userId: String(userId),
    movieId: String(movieId),
    addedAt: addedAt || new Date().toISOString().split('T')[0],
    ...(movie ? { movie } : {}),
  }
  return api.post('/watchlist', payload)
}

/** Delete a watchlist record by its db.json record id. */
export function deleteWatchlistItem(recordId) {
  return api.delete(`/watchlist/${encodeURIComponent(recordId)}`)
}

/** Remove watchlist record(s) matching userId + movieId. */
export async function removeWatchlistByMovieId(userId, movieId) {
  const list = await fetchWatchlist(userId)
  const matches = Array.isArray(list)
    ? list.filter((rec) => String(rec.movieId) === String(movieId))
    : []
  if (matches.length === 0) return []
  await Promise.all(matches.map((rec) => deleteWatchlistItem(rec.id)))
  return matches
}

// ── Watched CRUD (/watched) ───────────────────────────────────────────────────

/** Fetch all watched records for a user. */
export function fetchWatched(userId) {
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : ''
  return api.get(`/watched${query}`)
}

/** Create a watched record in db.json. */
export function addWatchedItem({ userId, movieId, watchedAt, movie }) {
  const payload = {
    userId: String(userId),
    movieId: String(movieId),
    watchedAt: watchedAt || new Date().toISOString().split('T')[0],
    ...(movie ? { movie } : {}),
  }
  return api.post('/watched', payload)
}

/** Delete a watched record by its db.json record id. */
export function deleteWatchedItem(recordId) {
  return api.delete(`/watched/${encodeURIComponent(recordId)}`)
}

/** Remove watched record(s) matching userId + movieId. */
export async function removeWatchedByMovieId(userId, movieId) {
  const list = await fetchWatched(userId)
  const matches = Array.isArray(list)
    ? list.filter((rec) => String(rec.movieId) === String(movieId))
    : []
  if (matches.length === 0) return []
  await Promise.all(matches.map((rec) => deleteWatchedItem(rec.id)))
  return matches
}

// ── Reviews CRUD (/reviews) ───────────────────────────────────────────────────

/** Fetch all reviews for a specific movie. */
export function fetchMovieReviews(movieId) {
  return api.get(`/reviews?movieId=${encodeURIComponent(String(movieId))}`)
}

/** Create a new review in db.json /reviews. */
export function createMovieReview({ movieId, userId, userName, rating, comment }) {
  const payload = {
    movieId: String(movieId),
    userId: String(userId || 'u1'),
    userName: userName || 'MovieVerse User',
    rating: Number(rating),
    comment: comment.trim(),
    createdAt: new Date().toISOString().split('T')[0],
  }
  return api.post('/reviews', payload)
}

/** Update an existing review's rating or comment. */
export function updateMovieReview(reviewId, { rating, comment }) {
  return api.patch(`/reviews/${encodeURIComponent(reviewId)}`, {
    rating: Number(rating),
    comment: comment.trim(),
  })
}

/** Delete a review by its id. */
export function deleteMovieReview(reviewId) {
  return api.delete(`/reviews/${encodeURIComponent(reviewId)}`)
}
