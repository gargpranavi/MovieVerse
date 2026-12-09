import { useCallback, useContext, useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import AuthContext from '../context/AuthContext.jsx'
import {
  loadWatchlist,
  loadWatched,
  addToWatchlistAsync,
  removeFromWatchlistAsync,
  clearWatchlistAsync,
  addToWatchedAsync,
  removeFromWatchedAsync,
  clearWatchedAsync,
  updatePreferences as reduxUpdatePreferences,
  clearWatchlistError as reduxClearWatchlistError,
  clearWatchedError as reduxClearWatchedError,
  selectWatchlist,
  selectWatchedHistory,
  selectWatchlistCount,
  selectWatchedCount,
  selectPreferences,
  selectWatchlistLoading,
  selectWatchedLoading,
  selectWatchlistStatus,
  selectWatchedStatus,
  selectWatchlistError,
  selectWatchedError,
  selectWatchlistMutating,
  selectWatchedMutating,
} from './slices/watchlistSlice.js'

function resolveUserId(user) {
  if (!user?.id || user.id === 'user-demo-piyush') return 'u1'
  return String(user.id)
}

/**
 * useWatchlist Hook — powered by Redux Toolkit + JSON Server!
 * Connects Watchlist and Watched state, loading/error states, and CRUD actions.
 */
export function useWatchlist() {
  const dispatch = useDispatch()
  const authCtx = useContext(AuthContext)
  const userId = resolveUserId(authCtx?.user)

  // State from Redux
  const watchlist = useSelector(selectWatchlist)
  const watchedHistory = useSelector(selectWatchedHistory)
  const userPreferences = useSelector(selectPreferences)
  const watchlistCount = useSelector(selectWatchlistCount)
  const watchedCount = useSelector(selectWatchedCount)

  const watchlistLoading = useSelector(selectWatchlistLoading)
  const watchedLoading = useSelector(selectWatchedLoading)
  const watchlistStatus = useSelector(selectWatchlistStatus)
  const watchedStatus = useSelector(selectWatchedStatus)
  const watchlistError = useSelector(selectWatchlistError)
  const watchedError = useSelector(selectWatchedError)
  const watchlistMutating = useSelector(selectWatchlistMutating)
  const watchedMutating = useSelector(selectWatchedMutating)
  const loadedWatchlistUserId = useSelector((s) => s.watchlist.loadedWatchlistUserId)
  const loadedWatchedUserId = useSelector((s) => s.watchlist.loadedWatchedUserId)

  // Load watchlist from JSON Server when needed (initial mount or user change)
  useEffect(() => {
    if (
      watchlistStatus === 'idle' ||
      (loadedWatchlistUserId !== null &&
        loadedWatchlistUserId !== userId &&
        watchlistStatus !== 'loading')
    ) {
      dispatch(loadWatchlist(userId))
    }
  }, [dispatch, userId, watchlistStatus, loadedWatchlistUserId])

  // Load watched list from JSON Server when needed (initial mount or user change)
  useEffect(() => {
    if (
      watchedStatus === 'idle' ||
      (loadedWatchedUserId !== null &&
        loadedWatchedUserId !== userId &&
        watchedStatus !== 'loading')
    ) {
      dispatch(loadWatched(userId))
    }
  }, [dispatch, userId, watchedStatus, loadedWatchedUserId])

  const refreshWatchlist = useCallback(
    () => dispatch(loadWatchlist(userId)).unwrap(),
    [dispatch, userId]
  )

  const refreshWatched = useCallback(
    () => dispatch(loadWatched(userId)).unwrap(),
    [dispatch, userId]
  )

  // CRUD actions persisted to JSON Server
  const addToWatchlist = useCallback(
    (movie) => dispatch(addToWatchlistAsync({ userId, movie })).unwrap(),
    [dispatch, userId]
  )

  const removeFromWatchlist = useCallback(
    (id) => dispatch(removeFromWatchlistAsync({ userId, movieId: id })).unwrap(),
    [dispatch, userId]
  )

  const toggleWatchlist = useCallback(
    (movie) => {
      if (!movie || movie.id === undefined || movie.id === null) return false
      const currentlyIn = watchlist.some((item) => String(item.id) === String(movie.id))
      if (currentlyIn) {
        dispatch(removeFromWatchlistAsync({ userId, movieId: movie.id }))
      } else {
        dispatch(addToWatchlistAsync({ userId, movie }))
      }
      return !currentlyIn
    },
    [dispatch, userId, watchlist]
  )

  const isInWatchlist = useCallback(
    (id) => {
      if (id === undefined || id === null) return false
      return watchlist.some((item) => String(item.id) === String(id))
    },
    [watchlist]
  )

  const clearWatchlist = useCallback(
    () => dispatch(clearWatchlistAsync(userId)).unwrap(),
    [dispatch, userId]
  )

  const addToWatched = useCallback(
    (movie, dateStr) =>
      dispatch(addToWatchedAsync({ userId, movie, date: dateStr })).unwrap(),
    [dispatch, userId]
  )

  const removeFromWatched = useCallback(
    (id) => dispatch(removeFromWatchedAsync({ userId, movieId: id })).unwrap(),
    [dispatch, userId]
  )

  const toggleWatched = useCallback(
    (movie) => {
      if (!movie || movie.id === undefined || movie.id === null) return false
      const currentlyWatched = watchedHistory.some(
        (item) => String(item.id) === String(movie.id)
      )
      if (currentlyWatched) {
        dispatch(removeFromWatchedAsync({ userId, movieId: movie.id }))
      } else {
        dispatch(addToWatchedAsync({ userId, movie }))
      }
      return !currentlyWatched
    },
    [dispatch, userId, watchedHistory]
  )

  const isWatched = useCallback(
    (id) => {
      if (id === undefined || id === null) return false
      return watchedHistory.some((item) => String(item.id) === String(id))
    },
    [watchedHistory]
  )

  const getWatchedDate = useCallback(
    (id) => {
      if (id === undefined || id === null) return null
      const item = watchedHistory.find((i) => String(i.id) === String(id))
      return item ? item.watchedDate || item.watchedAt || null : null
    },
    [watchedHistory]
  )

  const clearWatched = useCallback(
    () => dispatch(clearWatchedAsync(userId)).unwrap(),
    [dispatch, userId]
  )

  const clearWatchlistError = useCallback(() => {
    dispatch(reduxClearWatchlistError())
  }, [dispatch])

  const clearWatchedError = useCallback(() => {
    dispatch(reduxClearWatchedError())
  }, [dispatch])

  const updatePreferences = useCallback(
    (partialPrefs) => {
      dispatch(reduxUpdatePreferences(partialPrefs))
    },
    [dispatch]
  )

  const setPreference = useCallback(
    (key, value) => {
      dispatch(reduxUpdatePreferences({ [key]: value }))
    },
    [dispatch]
  )

  return useMemo(
    () => ({
      // User
      userId,

      // State
      watchlist,
      watchedHistory,
      watched: watchedHistory,
      userPreferences,
      preferences: userPreferences,

      // Loading & Error states
      watchlistLoading,
      watchedLoading,
      loading: watchlistLoading || watchedLoading,
      watchlistStatus,
      watchedStatus,
      watchlistError,
      watchedError,
      error: watchlistError || watchedError,
      watchlistMutating,
      watchedMutating,

      // Counts
      watchlistCount,
      watchedCount,

      // Watchlist helpers
      refreshWatchlist,
      addToWatchlist,
      removeFromWatchlist,
      toggleWatchlist,
      isInWatchlist,
      clearWatchlist,
      clearWatchlistError,

      // Watched helpers
      refreshWatched,
      addToWatched,
      removeFromWatched,
      toggleWatched,
      isWatched,
      getWatchedDate,
      clearWatched,
      clearWatchedError,

      // Preferences helpers
      updatePreferences,
      setPreference,

      // Raw Redux Dispatch
      dispatch,
    }),
    [
      userId,
      watchlist,
      watchedHistory,
      userPreferences,
      watchlistLoading,
      watchedLoading,
      watchlistStatus,
      watchedStatus,
      watchlistError,
      watchedError,
      watchlistMutating,
      watchedMutating,
      watchlistCount,
      watchedCount,
      refreshWatchlist,
      addToWatchlist,
      removeFromWatchlist,
      toggleWatchlist,
      isInWatchlist,
      clearWatchlist,
      clearWatchlistError,
      refreshWatched,
      addToWatched,
      removeFromWatched,
      toggleWatched,
      isWatched,
      getWatchedDate,
      clearWatched,
      clearWatchedError,
      updatePreferences,
      setPreference,
      dispatch,
    ]
  )
}
