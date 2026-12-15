import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/layout/DashboardLayout/DashboardLayout.jsx'
import MovieCard from '../../components/movie/MovieCard/MovieCard.jsx'
import FilterSortBar, { EmptyFilterState } from '../../components/common/FilterSortBar/FilterSortBar.jsx'
import { useFilterSort } from '../../hooks/useFilterSort.js'
import { filterAndSortItems } from '../../utils/filterSort.js'
import { getLikes } from '../../utils/likes.js'
import styles from './FavouritesPage.module.css'

export default function FavouritesPage() {
  const [favourites, setFavourites] = useState(() => getLikes())
  const {
    sortBy,
    genre,
    setSortBy,
    setGenre,
    handleClearFilters,
    isFiltering,
  } = useFilterSort()

  useEffect(() => {
    const syncLikes = () => setFavourites(getLikes())
    window.addEventListener('likesUpdated', syncLikes)
    window.addEventListener('storage', syncLikes)
    return () => {
      window.removeEventListener('likesUpdated', syncLikes)
      window.removeEventListener('storage', syncLikes)
    }
  }, [])

  const validFavourites = useMemo(
    () => favourites.filter((m) => m && m.id),
    [favourites]
  )

  const filteredFavourites = useMemo(
    () => filterAndSortItems(validFavourites, { genre, sortBy }),
    [validFavourites, genre, sortBy]
  )

  return (
    <DashboardLayout>
      <div className={styles.page}>
        <header className={styles.header}>
          <div className={styles.titleRow}>
            <span className={styles.heartBadge} aria-hidden="true">❤️</span>
            <div>
              <h1 className={styles.title}>My Favourites</h1>
              <p className={styles.subtitle}>
                {validFavourites.length} liked {validFavourites.length === 1 ? 'title' : 'titles'}
              </p>
            </div>
          </div>
          <Link to="/profile" className={styles.backLink}>
            View Profile →
          </Link>
        </header>

        {validFavourites.length > 0 && (
          <FilterSortBar
            sortBy={sortBy}
            genre={genre}
            onSortChange={setSortBy}
            onGenreChange={setGenre}
            onClear={handleClearFilters}
            filteredCount={filteredFavourites.length}
            totalCount={validFavourites.length}
            isFiltering={isFiltering}
            idPrefix="favourites"
            itemLabel="favourites"
          />
        )}

        {validFavourites.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No favourites yet</p>
            <p className={styles.emptyText}>
              Click the heart button on any movie or series to save it here.
            </p>
            <Link to="/home" className={styles.browseBtn}>
              Browse Movies
            </Link>
          </div>
        ) : filteredFavourites.length === 0 ? (
          <EmptyFilterState itemLabel="favourites" onClear={handleClearFilters} />
        ) : (
          <div className={styles.grid}>
            {filteredFavourites.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
