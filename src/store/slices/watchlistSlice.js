import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import {
  fetchCatalogMovies,
  fetchWatchlist,
  addWatchlistItem,
  deleteWatchlistItem,
  removeWatchlistByMovieId,
  fetchWatched,
  addWatchedItem,
  deleteWatchedItem,
  removeWatchedByMovieId,
} from '../../services/api/api.js'
import { shows } from '../../data/index.js'
import { fallbackAnime } from '../../data/animeData.js'

const WATCHLIST_LS_KEY = 'watchlist'
const WATCHED_LS_KEY = 'movieverse_watched'
const PREFS_LS_KEY = 'movieverse_preferences'

const DEFAULT_PREFERENCES = {
  theme: 'dark',
  autoPlayTrailers: true,
  preferredGenres: [],
  notifyOnRelease: true,
  compactView: false,
  language: 'en',
}

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    console.error(e)
  }
}

function getTodayIso() {
  return new Date().toISOString().split('T')[0]
}

function buildMovieLookup(catalogMovies = []) {
  const map = new Map()
  for (const show of shows) {
    if (show?.id != null) map.set(String(show.id), show)
  }
  for (const anime of fallbackAnime) {
    if (anime?.id != null) map.set(String(anime.id), anime)
  }
  // db.json /movies entries take priority for matching IDs (e.g. id "1" -> Inception)
  if (Array.isArray(catalogMovies)) {
    for (const movie of catalogMovies) {
      if (movie?.id != null) map.set(String(movie.id), movie)
    }
  }
  return map
}

function compactMovieSnapshot(movie) {
  if (!movie || typeof movie !== 'object') return undefined
  const fields = [
    'id',
    'tmdbId',
    'title',
    'name',
    'poster',
    'image',
    'backdrop',
    'rating',
    'genres',
    'genre',
    'year',
    'description',
    'mediaType',
    'source',
    'status',
    'ageRating',
    'duration',
    'runtime',
    'language',
    'network',
  ]
  const snapshot = {}
  for (const key of fields) {
    if (movie[key] !== undefined) snapshot[key] = movie[key]
  }
  return snapshot
}

function hydrateRecord(record, movieLookup, extraMovie = null, type = 'watchlist') {
  const movieId = String(record.movieId)
  const base = record.movie || movieLookup.get(movieId) || extraMovie || {}

  const rawGenres = base.genres || (base.genre ? [base.genre] : [])
  const genres = Array.isArray(rawGenres) ? rawGenres : [rawGenres]
  const title = base.title || base.name || `Movie #${movieId}`

  const hydrated = {
    ...base,
    id: movieId,
    serverRecordId: record.id !== undefined && record.id !== null ? String(record.id) : null,
    userId: record.userId ? String(record.userId) : 'u1',
    title,
    name: base.name || title,
    poster: base.poster || (typeof base.image === 'string' ? base.image : base.image?.medium || base.image?.original) || null,
    genres,
  }

  if (type === 'watchlist') {
    hydrated.addedAt = record.addedAt || base.addedAt || getTodayIso()
  } else {
    const watchedDate = record.watchedAt || base.watchedDate || base.watchedAt || getTodayIso()
    hydrated.watchedDate = watchedDate
    hydrated.watchedAt = watchedDate
  }

  return hydrated
}

// ── Async Thunks (JSON Server) ────────────────────────────────────────────────

export const loadWatchlist = createAsyncThunk(
  'watchlist/loadWatchlist',
  async (userId = 'u1', { rejectWithValue }) => {
    try {
      const [records, catalogMovies] = await Promise.all([
        fetchWatchlist(userId),
        fetchCatalogMovies().catch(() => []),
      ])
      const lookup = buildMovieLookup(catalogMovies)
      const list = Array.isArray(records)
        ? records.map((rec) => hydrateRecord(rec, lookup, null, 'watchlist'))
        : []
      writeStorage(WATCHLIST_LS_KEY, list)
      return { userId: String(userId), items: list }
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load watchlist')
    }
  }
)

export const loadWatched = createAsyncThunk(
  'watchlist/loadWatched',
  async (userId = 'u1', { rejectWithValue }) => {
    try {
      const [records, catalogMovies] = await Promise.all([
        fetchWatched(userId),
        fetchCatalogMovies().catch(() => []),
      ])
      const lookup = buildMovieLookup(catalogMovies)
      const list = Array.isArray(records)
        ? records.map((rec) => hydrateRecord(rec, lookup, null, 'watched'))
        : []
      writeStorage(WATCHED_LS_KEY, list)
      return { userId: String(userId), items: list }
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load watched list')
    }
  }
)

export const addToWatchlistAsync = createAsyncThunk(
  'watchlist/addToWatchlistAsync',
  async ({ userId = 'u1', movie }, { getState, rejectWithValue }) => {
    if (!movie || movie.id === undefined || movie.id === null) {
      return rejectWithValue('Invalid movie item')
    }
    const movieId = String(movie.id)
    const existing = getState().watchlist.watchlist.find(
      (item) => String(item.id) === movieId
    )
    if (existing) return existing

    try {
      const created = await addWatchlistItem({
        userId,
        movieId,
        addedAt: getTodayIso(),
        movie: compactMovieSnapshot(movie),
      })
      const lookup = buildMovieLookup()
      return hydrateRecord(created, lookup, movie, 'watchlist')
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to add to watchlist')
    }
  }
)

export const removeFromWatchlistAsync = createAsyncThunk(
  'watchlist/removeFromWatchlistAsync',
  async ({ userId = 'u1', movieId }, { getState, rejectWithValue }) => {
    const idStr = String(movieId)
    const existing = getState().watchlist.watchlist.find(
      (item) => String(item.id) === idStr
    )
    try {
      if (existing?.serverRecordId) {
        await deleteWatchlistItem(existing.serverRecordId)
      } else {
        await removeWatchlistByMovieId(userId, idStr)
      }
      return idStr
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to remove from watchlist')
    }
  }
)

export const clearWatchlistAsync = createAsyncThunk(
  'watchlist/clearWatchlistAsync',
  async (userId = 'u1', { getState, rejectWithValue }) => {
    const items = getState().watchlist.watchlist
    try {
      await Promise.all(
        items.map((item) =>
          item.serverRecordId
            ? deleteWatchlistItem(item.serverRecordId)
            : removeWatchlistByMovieId(userId, item.id)
        )
      )
      return []
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to clear watchlist')
    }
  }
)

export const addToWatchedAsync = createAsyncThunk(
  'watchlist/addToWatchedAsync',
  async ({ userId = 'u1', movie, date }, { getState, rejectWithValue }) => {
    if (!movie || movie.id === undefined || movie.id === null) {
      return rejectWithValue('Invalid movie item')
    }
    const movieId = String(movie.id)
    const existing = getState().watchlist.watchedHistory.find(
      (item) => String(item.id) === movieId
    )
    if (existing) return existing

    const watchedAt = date || movie.watchedDate || movie.watchedAt || getTodayIso()

    try {
      const created = await addWatchedItem({
        userId,
        movieId,
        watchedAt,
        movie: compactMovieSnapshot(movie),
      })
      const lookup = buildMovieLookup()
      return hydrateRecord(created, lookup, movie, 'watched')
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to mark as watched')
    }
  }
)

export const removeFromWatchedAsync = createAsyncThunk(
  'watchlist/removeFromWatchedAsync',
  async ({ userId = 'u1', movieId }, { getState, rejectWithValue }) => {
    const idStr = String(movieId)
    const existing = getState().watchlist.watchedHistory.find(
      (item) => String(item.id) === idStr
    )
    try {
      if (existing?.serverRecordId) {
        await deleteWatchedItem(existing.serverRecordId)
      } else {
        await removeWatchedByMovieId(userId, idStr)
      }
      return idStr
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to remove from watched list')
    }
  }
)

export const clearWatchedAsync = createAsyncThunk(
  'watchlist/clearWatchedAsync',
  async (userId = 'u1', { getState, rejectWithValue }) => {
    const items = getState().watchlist.watchedHistory
    try {
      await Promise.all(
        items.map((item) =>
          item.serverRecordId
            ? deleteWatchedItem(item.serverRecordId)
            : removeWatchedByMovieId(userId, item.id)
        )
      )
      return []
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to clear watched list')
    }
  }
)

// ── Initial State ─────────────────────────────────────────────────────────────

const initialState = {
  watchlist: [],
  watchedHistory: [],
  watchlistStatus: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
  watchedStatus: 'idle',
  loadedWatchlistUserId: null,
  loadedWatchedUserId: null,
  watchlistError: null,
  watchedError: null,
  watchlistMutating: false,
  watchedMutating: false,
  userPreferences: readStorage(PREFS_LS_KEY, DEFAULT_PREFERENCES),
}

export const watchlistSlice = createSlice({
  name: 'watchlist',
  initialState,
  reducers: {
    addToWatchlist: (state, action) => {
      const movie = action.payload
      if (!movie || movie.id === undefined || movie.id === null) return
      const exists = state.watchlist.some((item) => String(item.id) === String(movie.id))
      if (!exists) {
        state.watchlist.push(movie)
        writeStorage(WATCHLIST_LS_KEY, state.watchlist)
      }
    },

    removeFromWatchlist: (state, action) => {
      const id = action.payload
      state.watchlist = state.watchlist.filter((item) => String(item.id) !== String(id))
      writeStorage(WATCHLIST_LS_KEY, state.watchlist)
    },

    addToWatched: (state, action) => {
      const payload = action.payload || {}
      const movie = payload.movie ? payload.movie : payload
      const date = payload.date
      if (!movie || movie.id === undefined || movie.id === null) return

      const watchedDate = date || movie.watchedDate || getTodayIso()
      const existingIndex = state.watchedHistory.findIndex(
        (item) => String(item.id) === String(movie.id)
      )
      const entry = {
        ...movie,
        watchedDate,
        watchedAt: watchedDate,
      }
      if (existingIndex >= 0) {
        state.watchedHistory[existingIndex] = entry
      } else {
        state.watchedHistory.unshift(entry)
      }
      writeStorage(WATCHED_LS_KEY, state.watchedHistory)
    },

    removeFromWatched: (state, action) => {
      const id = action.payload
      state.watchedHistory = state.watchedHistory.filter(
        (item) => String(item.id) !== String(id)
      )
      writeStorage(WATCHED_LS_KEY, state.watchedHistory)
    },

    updatePreferences: (state, action) => {
      state.userPreferences = {
        ...state.userPreferences,
        ...action.payload,
      }
      writeStorage(PREFS_LS_KEY, state.userPreferences)
    },

    clearWatchlistError: (state) => {
      state.watchlistError = null
    },

    clearWatchedError: (state) => {
      state.watchedError = null
    },

    clearWatchlist: (state) => {
      state.watchlist = []
      try {
        localStorage.removeItem(WATCHLIST_LS_KEY)
      } catch (e) {
        console.error(e)
      }
    },

    clearWatched: (state) => {
      state.watchedHistory = []
      try {
        localStorage.removeItem(WATCHED_LS_KEY)
      } catch (e) {
        console.error(e)
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // ── Load Watchlist ────────────────────────────────────────────────────
      .addCase(loadWatchlist.pending, (state, action) => {
        state.watchlistStatus = 'loading'
        state.loadedWatchlistUserId = String(action.meta.arg || 'u1')
        state.watchlistError = null
      })
      .addCase(loadWatchlist.fulfilled, (state, action) => {
        state.watchlistStatus = 'succeeded'
        state.loadedWatchlistUserId = action.payload.userId
        state.watchlist = action.payload.items
        state.watchlistError = null
      })
      .addCase(loadWatchlist.rejected, (state, action) => {
        state.watchlistStatus = 'failed'
        state.watchlistError = action.payload || action.error.message || 'Failed to load watchlist'
      })

      // ── Load Watched ──────────────────────────────────────────────────────
      .addCase(loadWatched.pending, (state, action) => {
        state.watchedStatus = 'loading'
        state.loadedWatchedUserId = String(action.meta.arg || 'u1')
        state.watchedError = null
      })
      .addCase(loadWatched.fulfilled, (state, action) => {
        state.watchedStatus = 'succeeded'
        state.loadedWatchedUserId = action.payload.userId
        state.watchedHistory = action.payload.items
        state.watchedError = null
      })
      .addCase(loadWatched.rejected, (state, action) => {
        state.watchedStatus = 'failed'
        state.watchedError = action.payload || action.error.message || 'Failed to load watched list'
      })

      // ── Add Watchlist ─────────────────────────────────────────────────────
      .addCase(addToWatchlistAsync.pending, (state) => {
        state.watchlistMutating = true
        state.watchlistError = null
      })
      .addCase(addToWatchlistAsync.fulfilled, (state, action) => {
        state.watchlistMutating = false
        const item = action.payload
        if (!state.watchlist.some((w) => String(w.id) === String(item.id))) {
          state.watchlist.push(item)
          writeStorage(WATCHLIST_LS_KEY, state.watchlist)
        }
      })
      .addCase(addToWatchlistAsync.rejected, (state, action) => {
        state.watchlistMutating = false
        state.watchlistError = action.payload || action.error.message || 'Failed to add to watchlist'
      })

      // ── Remove Watchlist ──────────────────────────────────────────────────
      .addCase(removeFromWatchlistAsync.pending, (state) => {
        state.watchlistMutating = true
        state.watchlistError = null
      })
      .addCase(removeFromWatchlistAsync.fulfilled, (state, action) => {
        state.watchlistMutating = false
        state.watchlist = state.watchlist.filter(
          (item) => String(item.id) !== String(action.payload)
        )
        writeStorage(WATCHLIST_LS_KEY, state.watchlist)
      })
      .addCase(removeFromWatchlistAsync.rejected, (state, action) => {
        state.watchlistMutating = false
        state.watchlistError = action.payload || action.error.message || 'Failed to remove from watchlist'
      })

      // ── Clear Watchlist ───────────────────────────────────────────────────
      .addCase(clearWatchlistAsync.pending, (state) => {
        state.watchlistMutating = true
        state.watchlistError = null
      })
      .addCase(clearWatchlistAsync.fulfilled, (state) => {
        state.watchlistMutating = false
        state.watchlist = []
        writeStorage(WATCHLIST_LS_KEY, [])
      })
      .addCase(clearWatchlistAsync.rejected, (state, action) => {
        state.watchlistMutating = false
        state.watchlistError = action.payload || action.error.message || 'Failed to clear watchlist'
      })

      // ── Add Watched ───────────────────────────────────────────────────────
      .addCase(addToWatchedAsync.pending, (state) => {
        state.watchedMutating = true
        state.watchedError = null
      })
      .addCase(addToWatchedAsync.fulfilled, (state, action) => {
        state.watchedMutating = false
        const item = action.payload
        const idx = state.watchedHistory.findIndex(
          (w) => String(w.id) === String(item.id)
        )
        if (idx >= 0) {
          state.watchedHistory[idx] = item
        } else {
          state.watchedHistory.unshift(item)
        }
        writeStorage(WATCHED_LS_KEY, state.watchedHistory)
      })
      .addCase(addToWatchedAsync.rejected, (state, action) => {
        state.watchedMutating = false
        state.watchedError = action.payload || action.error.message || 'Failed to mark as watched'
      })

      // ── Remove Watched ────────────────────────────────────────────────────
      .addCase(removeFromWatchedAsync.pending, (state) => {
        state.watchedMutating = true
        state.watchedError = null
      })
      .addCase(removeFromWatchedAsync.fulfilled, (state, action) => {
        state.watchedMutating = false
        state.watchedHistory = state.watchedHistory.filter(
          (item) => String(item.id) !== String(action.payload)
        )
        writeStorage(WATCHED_LS_KEY, state.watchedHistory)
      })
      .addCase(removeFromWatchedAsync.rejected, (state, action) => {
        state.watchedMutating = false
        state.watchedError = action.payload || action.error.message || 'Failed to remove from watched list'
      })

      // ── Clear Watched ─────────────────────────────────────────────────────
      .addCase(clearWatchedAsync.pending, (state) => {
        state.watchedMutating = true
        state.watchedError = null
      })
      .addCase(clearWatchedAsync.fulfilled, (state) => {
        state.watchedMutating = false
        state.watchedHistory = []
        writeStorage(WATCHED_LS_KEY, [])
      })
      .addCase(clearWatchedAsync.rejected, (state, action) => {
        state.watchedMutating = false
        state.watchedError = action.payload || action.error.message || 'Failed to clear watched list'
      })
  },
})

export const {
  addToWatchlist,
  removeFromWatchlist,
  addToWatched,
  removeFromWatched,
  updatePreferences,
  clearWatchlistError,
  clearWatchedError,
  clearWatchlist,
  clearWatched,
} = watchlistSlice.actions

// Selectors
export const selectWatchlist = (state) => state.watchlist.watchlist
export const selectWatchedHistory = (state) => state.watchlist.watchedHistory
export const selectWatchlistCount = (state) => state.watchlist.watchlist.length
export const selectWatchedCount = (state) => state.watchlist.watchedHistory.length
export const selectPreferences = (state) => state.watchlist.userPreferences
export const selectWatchlistLoading = (state) => state.watchlist.watchlistStatus === 'loading'
export const selectWatchedLoading = (state) => state.watchlist.watchedStatus === 'loading'
export const selectWatchlistStatus = (state) => state.watchlist.watchlistStatus
export const selectWatchedStatus = (state) => state.watchlist.watchedStatus
export const selectWatchlistError = (state) => state.watchlist.watchlistError
export const selectWatchedError = (state) => state.watchlist.watchedError
export const selectWatchlistMutating = (state) => state.watchlist.watchlistMutating
export const selectWatchedMutating = (state) => state.watchlist.watchedMutating

export default watchlistSlice.reducer
