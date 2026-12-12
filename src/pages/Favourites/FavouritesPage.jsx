import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/layout/DashboardLayout/DashboardLayout.jsx'
import MovieCard from '../../components/movie/MovieCard/MovieCard.jsx'
import { getLikes } from '../../utils/likes.js'
import styles from './FavouritesPage.module.css'

export default function FavouritesPage() {
  const [favourites, setFavourites] = useState(() => getLikes())

  useEffect(() => {
    const syncLikes = () => setFavourites(getLikes())
    window.addEventListener('likesUpdated', syncLikes)
    window.addEventListener('storage', syncLikes)
    return () => {
      window.removeEventListener('likesUpdated', syncLikes)
      window.removeEventListener('storage', syncLikes)
    }
  }, [])

  return (
    <DashboardLayout>
      <div className={styles.page}>
        <header className={styles.header}>
          <div className={styles.titleRow}>
            <span className={styles.heartBadge} aria-hidden="true">❤️</span>
            <div>
              <h1 className={styles.title}>My Favourites</h1>
              <p className={styles.subtitle}>
                {favourites.length} liked {favourites.length === 1 ? 'title' : 'titles'}
              </p>
            </div>
          </div>
          <Link to="/profile" className={styles.backLink}>
            View Profile →
          </Link>
        </header>

        {favourites.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No favourites yet</p>
            <p className={styles.emptyText}>
              Click the heart button on any movie or series to save it here.
            </p>
            <Link to="/home" className={styles.browseBtn}>
              Browse Movies
            </Link>
          </div>
        ) : (
          <div className={styles.grid}>
            {favourites.filter((m) => m && m.id).map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
