import { useState, useCallback } from 'react'

export function useFilterSort(initialSort = 'default', initialGenre = 'all') {
  const [sortBy, setSortBy] = useState(initialSort)
  const [genre, setGenre] = useState(initialGenre)

  const handleClearFilters = useCallback(() => {
    setSortBy('default')
    setGenre('all')
  }, [])

  const isFiltering = sortBy !== 'default' || genre !== 'all'

  return {
    sortBy,
    genre,
    setSortBy,
    setGenre,
    handleClearFilters,
    isFiltering,
  }
}
