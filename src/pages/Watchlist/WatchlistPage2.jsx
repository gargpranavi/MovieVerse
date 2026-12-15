/*
   MovieVerse – WatchlistPage2.jsx
   Member 2 | Watchlist Page
   Wired to JSON Server (/watchlist) via Redux Toolkit (useWatchlist hook)
   with loading and error states.
*/

import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/layout/DashboardLayout/DashboardLayout.jsx'
import WatchlistCard2 from '../../components/watchlist/WatchlistCard/WatchlistCard2.jsx'
import EmptyState2     from '../../components/common/EmptyState/EmptyState2.jsx'
import FilterSortBar, { EmptyFilterState } from '../../components/common/FilterSortBar/FilterSortBar.jsx'
import { useFilterSort } from '../../hooks/useFilterSort.js'
import { filterAndSortItems } from '../../utils/filterSort.js'
import styles          from './WatchlistPage2.module.css'

import { useWatchlist } from '../../store/useWatchlist.js'
import { useToast } from '../../components/common/Toast/index.js'

/* Inline SVG icons */
function BookmarkIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8"/>
      <line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )
}

/* Main WatchlistPage2 Component */
export default function WatchlistPage2() {
  const {
    watchlist,
    watchlistLoading,
    watchlistError,
    watchlistMutating,
    refreshWatchlist,
    removeFromWatchlist,
    addToWatched,
    clearWatchlistError,
  } = useWatchlist()
  const { toast } = useToast()

  /* Local UI state */
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('default')
  const {
    sortBy: barSortBy,
    genre,
    setSortBy: setBarSortBy,
    setGenre,
    handleClearFilters,
    isFiltering,
  } = useFilterSort()

  /* Remove show from watchlist (persisted to JSON Server) */
  async function handleRemove(id, title) {
    const showTitle = title || 'Show'
    try {
      await removeFromWatchlist(id)
      toast.info(`Removed '${showTitle}' from Watchlist`)
    } catch (err) {
      toast.error(err?.message || `Failed to remove '${showTitle}' from Watchlist`)
    }
  }

  /* Mark as watched (adds to /watched and removes from /watchlist in JSON Server) */
  async function handleMarkWatched(show) {
    const showTitle = show.name || show.title || 'Show'
    try {
      await addToWatched(show)
      await removeFromWatchlist(show.id)
      toast.markedAsWatched(showTitle)
    } catch (err) {
      toast.error(err?.message || `Failed to mark '${showTitle}' as watched`)
    }
  }

  /* Filtered + sorted watchlist */
  const displayed = useMemo(() => {
    const searched = watchlist.filter((s) =>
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
      return 0
    })
  }, [watchlist, search, genre, barSortBy, sortBy])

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
              <div className={styles.headerIcon}><BookmarkIcon /></div>
              <div>
                <h1 className={styles.pageTitle}>My Watchlist</h1>
                <p className={styles.pageSubtitle}>
                  {watchlistLoading
                    ? 'Syncing with server…'
                    : `${watchlist.length} ${watchlist.length === 1 ? 'show' : 'shows'} saved`}
                </p>
              </div>
            </div>

            {/* Controls */}
            <div className={styles.controls}>
              <div className={styles.searchWrapper}>
                <span className={styles.searchIcon}><SearchIcon /></span>
                <input
                  id="watchlistSearch"
                  className={styles.searchInput}
                  type="search"
                  placeholder="Search your watchlist…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search watchlist"
                />
              </div>

              <div className={styles.sortWrapper}>
                <label htmlFor="watchlistSort" className={styles.sortLabel}>Sort by</label>
                <select
                  id="watchlistSort"
                  className={styles.sortSelect}
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value)
                    setBarSortBy('default')
                  }}
                  aria-label="Sort watchlist"
                >
                  <option value="default">Default</option>
                  <option value="rating">Rating ↓</option>
                  <option value="title">Title A–Z</option>
                </select>
              </div>

              {/* Navigation to Watched */}
              <Link to="/watched" className={styles.navBtn} title="View Watched Movies">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
                <span>Watched</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className={styles.main} id="watchlistMain" aria-busy={watchlistLoading || watchlistMutating}>
          {/* Error state banner */}
          {watchlistError && (
            <div className={styles.statusBanner} role="alert">
              <div className={styles.statusBannerContent}>
                <span className={styles.statusBannerTitle}>Could not load Watchlist</span>
                <p className={styles.statusBannerMsg}>{watchlistError}</p>
              </div>
              <div className={styles.statusBannerActions}>
                <button
                  type="button"
                  className={styles.retryBtn}
                  onClick={() => refreshWatchlist().catch(() => {})}
                  disabled={watchlistLoading}
                >
                  {watchlistLoading ? 'Retrying…' : 'Retry'}
                </button>
                <button
                  type="button"
                  className={styles.dismissBtn}
                  onClick={clearWatchlistError}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Loading state */}
          {watchlistLoading && (
            <div aria-label="Loading watchlist">
              <div className={styles.loadingNote} role="status">
                <span className={styles.spinner} aria-hidden="true" />
                <span>Loading your watchlist from server…</span>
              </div>
              <div className={styles.grid}>
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className={styles.skeleton} />
                ))}
              </div>
            </div>
          )}

          {/* Filter and Sort controls */}
          {!watchlistLoading && watchlist.length > 0 && (
            <FilterSortBar
              sortBy={barSortBy}
              genre={genre}
              onSortChange={setBarSortBy}
              onGenreChange={setGenre}
              onClear={handleClearFilters}
              filteredCount={displayed.length}
              totalCount={watchlist.length}
              isFiltering={isFiltering}
              idPrefix="watchlist"
              itemLabel="shows"
            />
          )}

          {/* Empty state (only when not loading and no load error) */}
          {!watchlistLoading && !watchlistError && watchlist.length === 0 && <EmptyState2 />}

          {/* No search or filter results */}
          {!watchlistLoading && watchlist.length > 0 && displayed.length === 0 && (
            search ? (
              <div className={styles.noResults} role="status">
                No shows matched &ldquo;<strong>{search}</strong>&rdquo;
              </div>
            ) : (
              <EmptyFilterState itemLabel="watchlist shows" onClear={handleClearFilters} />
            )
          )}

          {/* Movie grid */}
          {!watchlistLoading && displayed.length > 0 && (
            <div className={styles.grid} role="list" aria-label="Watchlist shows">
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
                    onMarkWatched={() => handleMarkWatched(show)}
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
