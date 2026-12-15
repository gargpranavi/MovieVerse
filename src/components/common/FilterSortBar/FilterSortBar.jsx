/*
  FilterSortBar.jsx — Member 3
  Dropdown controls for sorting and genre filtering on the MoviesPage.
  Uses controlled dropdowns (useState) and immediately updates visible movies.
  Client-side only — filters/sorts the already-loaded movies array.
  Does NOT replace the infinite scroll; it operates on what is loaded.
*/
import styles from './FilterSortBar.module.css'

// Genre options for the filter dropdown (Anime uses 'Animation' genre in TMDB data)
export const GENRE_OPTIONS = [
  { value: 'all',       label: 'All Genres' },
  { value: 'Action',    label: 'Action' },
  { value: 'Science-Fiction', label: 'Sci-Fi' },
  { value: 'Drama',     label: 'Drama' },
  { value: 'Comedy',    label: 'Comedy' },
  { value: 'Animation', label: 'Anime / Animation' },
]

export const SORT_OPTIONS = [
  { value: 'default',      label: 'Popularity (Default)' },
  { value: 'rating',       label: 'Top Rated (TMDB)' },
  { value: 'release_date', label: 'Release Date (Newest First)' },
]

function FilterSelect({ id, label, value, options, onChange }) {
  return (
    <div className={styles.controlGroup}>
      <label htmlFor={id} className={styles.controlLabel}>{label}</label>
      <select
        id={id}
        className={styles.select}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  )
}

export default function FilterSortBar({
  sortBy,
  genre,
  onSortChange,
  onGenreChange,
  onClear,
  filteredCount,
  totalCount,
  isFiltering,
  idPrefix = 'movies',
  itemLabel = 'movies',
}) {
  const hasActiveFilters = isFiltering ?? (sortBy !== 'default' || genre !== 'all')

  return (
    <div className={styles.bar}>
      <div className={styles.controls}>
        <FilterSelect
          id={`${idPrefix}-sort`}
          label="Sort By"
          value={sortBy}
          options={SORT_OPTIONS}
          onChange={onSortChange}
        />

        <FilterSelect
          id={`${idPrefix}-genre`}
          label="Genre"
          value={genre}
          options={GENRE_OPTIONS}
          onChange={onGenreChange}
        />

        {hasActiveFilters && (
          <button
            className={styles.clearBtn}
            onClick={onClear}
            type="button"
            aria-label="Clear all filters"
          >
            ✕ Clear Filters
          </button>
        )}
      </div>

      {hasActiveFilters && (
        <div className={styles.resultInfo}>
          <span>
            Showing <strong>{filteredCount}</strong> of <strong>{totalCount}</strong> loaded
          </span>
          <span className={styles.filterNote}>
            (filters apply to loaded {itemLabel})
          </span>
        </div>
      )}
    </div>
  )
}

export function EmptyFilterState({ itemLabel = 'movies', onClear }) {
  return (
    <div className={styles.emptyFilterBox}>
      <span className={styles.emptyFilterIcon} aria-hidden="true">🔍</span>
      <p className={styles.emptyFilterMsg}>
        No {itemLabel} match the selected filters. Try a different genre or sort option, or{' '}
        <button
          type="button"
          className={styles.emptyFilterClearBtn}
          onClick={onClear}
        >
          clear filters
        </button>.
      </p>
    </div>
  )
}
