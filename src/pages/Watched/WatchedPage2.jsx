/*
   MovieVerse – WatchedPage2.jsx
   Member 2 | Watched Movies Page
   Wired to JSON Server (/watched) via Redux Toolkit (useWatchlist hook)
   with loading and error states.
*/

import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout   from '../../components/layout/DashboardLayout/DashboardLayout.jsx'
import WatchlistCard2    from '../../components/watchlist/WatchlistCard/WatchlistCard2.jsx'
import StatusBadge2      from '../../components/common/StatusBadge/StatusBadge2.jsx'
import FilterSortBar, { EmptyFilterState } from '../../components/common/FilterSortBar/FilterSortBar.jsx'
import { useFilterSort } from '../../hooks/useFilterSort.js'
import { filterAndSortItems } from '../../utils/filterSort.js'
import styles            from './WatchedPage2.module.css'
import { useWatchlist }  from '../../context/index.js'
import { useToast }      from '../../components/common/Toast/index.js'

function loadRatings() {
  try {
    return JSON.parse(localStorage.getItem('movieverse_ratings') || '[]')
  } catch {
    return []
  }
}

/* Icon Components */
function EyeIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
         aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
         aria-hidden="true">
      <circle cx="11" cy="11" r="8"/>
      <line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )
}

/* Main WatchedPage2 Component */
export default function WatchedPage2() {
  const {
    watchedHistory,
    watchedLoading,
    watchedError,
    watchedMutating,
    refreshWatched,
    removeFromWatched,
    addToWatchlist,
    clearWatchedError,
  } = useWatchlist()
  const { toast } = useToast()

  /* Local UI state */
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('date') // date | rating | title
  const {
    sortBy: barSortBy,
    genre,
    setSortBy: setBarSortBy,
    setGenre,
    handleClearFilters,
    isFiltering,
  } = useFilterSort()

  /* Merge local ratings for card display */
  const [watchedWithRatings, setWatchedWithRatings] = useState([])

  useEffect(() => {
    const ratings = loadRatings()
    const list = watchedHistory.map((show) => {
      const entry = ratings.find((r) => r.movieId === String(show.id))
      return entry ? { ...show, userRating: entry.rating } : show
    })
    setWatchedWithRatings(list)
  }, [watchedHistory])

  /* Remove from watched list (persisted to JSON Server) */
  async function handleRemove(id, title) {
    const showTitle = title || 'Show'
    try {
      await removeFromWatched(id)
      toast.info(`Removed '${showTitle}' from Watched`)
    } catch (err) {
      toast.error(err?.message || `Failed to remove '${showTitle}' from Watched`)
    }
  }

  /* Move back to Watchlist (deletes from /watched and adds to /watchlist in JSON Server) */
  async function handleMoveBack(show) {
    const showTitle = show.name || show.title || 'Show'
    const {
      watchedDate: _wd,
      watchedAt: _wa,
      userRating: _ur,
      serverRecordId: _sr,
      ...cleanShow
    } = show
    try {
      await removeFromWatched(show.id)
      await addToWatchlist(cleanShow)
      toast.addedToWatchlist(showTitle)
    } catch (err) {
      toast.error(err?.message || `Failed to move '${showTitle}' back to Watchlist`)
    }
  }

  /* Filtered + sorted watched list */
  const displayed = useMemo(() => {
    const searched = watchedWithRatings.filter((s) =>
      ((s.name || s.title) ?? '').toLowerCase().includes(search.toLowerCase())
    )
    const barFiltered = filterAndSortItems(searched, { genre, sortBy: barSortBy })
    if (barSortBy !== 'default') return barFiltered

    return [...barFiltered].sort((a, b) => {
      if (sortBy === 'rating') {
        const ratingB = Number(b.rating?.average ?? b.rating ?? 0)
        const ratingA = Number(a.rating?.average ?? a.rating ?? 0)
        return ratingB - ratingA
      }
      if (sortBy === 'title') {
        return ((a.name || a.title) ?? '').localeCompare((b.name || b.title) ?? '')
      }
      if (sortBy === 'date') {
        return (b.watchedDate ?? '').localeCompare(a.watchedDate ?? '')
      }
      return 0
    })
  }, [watchedWithRatings, search, genre, barSortBy, sortBy])

  const watched = watchedWithRatings

  return (
    <DashboardLayout>
      <div className={styles.page}>
        {/* Deep Space Background */}
        <div className={styles.bgScene} aria-hidden="true">
          <div className={styles.bgGlow1} />
          <div className={styles.bgGlow2} />
          <div className={styles.bgGlow3} />
        </div>

        {/* Page header */}
        <header className={styles.pageHeader}>
          <div className={styles.headerContent}>
            <div className={styles.headerLeft}>
              <div className={styles.headerIcon}><EyeIcon /></div>
              <div>
                <h1 className={styles.pageTitle}>Watched Movies</h1>
                <p className={styles.pageSubtitle}>
                  {watchedLoading
                    ? 'Syncing with server…'
                    : `${watched.length} ${watched.length === 1 ? 'show' : 'shows'} watched`}
                </p>
              </div>
            </div>

            {/* Right: controls */}
            <div className={styles.controls}>
              <div className={styles.searchWrapper}>
                <span className={styles.searchIcon}><SearchIcon /></span>
                <input
                  id="watchedSearch"
                  className={styles.searchInput}
                  type="search"
                  placeholder="Search watched…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search watched movies"
                />
              </div>

              <div className={styles.sortWrapper}>
                <label htmlFor="watchedSort" className={styles.sortLabel}>Sort by</label>
                <select
                  id="watchedSort"
                  className={styles.sortSelect}
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value)
                    setBarSortBy('default')
                  }}
                  aria-label="Sort watched movies"
                >
                  <option value="date">Date Watched ↓</option>
                  <option value="rating">Rating ↓</option>
                  <option value="title">Title A–Z</option>
                </select>
              </div>

              {/* Navigation to Watchlist */}
              <Link to="/watchlist" className={styles.navBtn} title="Back to Watchlist">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
                </svg>
                <span>Watchlist</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Stats bar */}
        {!watchedLoading && watched.length > 0 && (
          <div className={styles.statsBar}>
            <span className={styles.statItem}>
              <StatusBadge2 type="watched" size="md" label={`${watched.length} Watched`} />
            </span>
            {watched.filter((s) => s.status === 'Running').length > 0 && (
              <span className={styles.statItem}>
                <StatusBadge2
                  type="running"
                  size="md"
                  label={`${watched.filter((s) => s.status === 'Running').length} Still Airing`}
                />
              </span>
            )}
          </div>
        )}

        {/* Main content */}
        <main className={styles.main} id="watchedMain" aria-busy={watchedLoading || watchedMutating}>
          {/* Error state banner */}
          {watchedError && (
            <div className={styles.statusBanner} role="alert">
              <div className={styles.statusBannerContent}>
                <span className={styles.statusBannerTitle}>Could not load Watched list</span>
                <p className={styles.statusBannerMsg}>{watchedError}</p>
              </div>
              <div className={styles.statusBannerActions}>
                <button
                  type="button"
                  className={styles.retryBtn}
                  onClick={() => refreshWatched().catch(() => {})}
                  disabled={watchedLoading}
                >
                  {watchedLoading ? 'Retrying…' : 'Retry'}
                </button>
                <button
                  type="button"
                  className={styles.dismissBtn}
                  onClick={clearWatchedError}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Loading state */}
          {watchedLoading && (
            <div aria-label="Loading watched movies">
              <div className={styles.loadingNote} role="status">
                <span className={styles.spinner} aria-hidden="true" />
                <span>Loading your watched history from server…</span>
              </div>
              <div className={styles.grid}>
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className={styles.skeleton} />
                ))}
              </div>
            </div>
          )}

          {/* Filter and Sort controls */}
          {!watchedLoading && watched.length > 0 && (
            <FilterSortBar
              sortBy={barSortBy}
              genre={genre}
              onSortChange={setBarSortBy}
              onGenreChange={setGenre}
              onClear={handleClearFilters}
              filteredCount={displayed.length}
              totalCount={watched.length}
              isFiltering={isFiltering}
              idPrefix="watched"
              itemLabel="shows"
            />
          )}

          {/* Empty state (only when not loading and no load error) */}
          {!watchedLoading && !watchedError && watched.length === 0 && (
            <div className={styles.emptyWrapper}>
              <div className={styles.emptyIconRing}>
                <EyeIcon />
              </div>
              <h2 className={styles.emptyHeading}>Nothing watched yet!</h2>
              <p className={styles.emptySub}>
                Go to your <Link to="/watchlist" className={styles.emptyLink}>Watchlist</Link> and
                click the ✓ button on any show to mark it as watched.
              </p>
            </div>
          )}

          {/* No search or filter results */}
          {!watchedLoading && watched.length > 0 && displayed.length === 0 && (
            search ? (
              <div className={styles.noResults} role="status">
                No watched shows matched &ldquo;<strong>{search}</strong>&rdquo;
              </div>
            ) : (
              <EmptyFilterState itemLabel="watched shows" onClear={handleClearFilters} />
            )
          )}

          {/* Watched grid */}
          {!watchedLoading && displayed.length > 0 && (
            <div className={styles.grid} role="list" aria-label="Watched shows">
              {displayed.map((show, index) => (
                <div
                  key={show.id}
                  role="listitem"
                  className={styles.cardDrop}
                  style={{ animationDelay: `${index * 0.06}s` }}
                >
                  <WatchlistCard2
                    show={show}
                    onRemove={() => handleRemove(show.id, show.name || show.title)}
                    onMarkWatched={null}
                    onMoveBack={() => handleMoveBack(show)}
                    removeLabel="Remove from Watched"
                  />
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </DashboardLayout>
  )
}
