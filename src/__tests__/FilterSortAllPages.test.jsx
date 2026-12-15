import '@testing-library/jest-dom'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { configureStore } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import watchlistReducer from '../store/slices/watchlistSlice.js'
import { ToastProvider } from '../components/common/Toast/ToastContext.jsx'
import {
  matchesGenre,
  filterAndSortItems,
  dedupeItemsById,
} from '../utils/filterSort.js'

const { TextEncoder, TextDecoder } = require('node:util')
if (!global.TextEncoder) global.TextEncoder = TextEncoder
if (!global.TextDecoder) global.TextDecoder = TextDecoder

const { MemoryRouter } = require('react-router-dom')

jest.mock('../components/layout/DashboardLayout/DashboardLayout.jsx', () => ({
  __esModule: true,
  default: ({ children }) => <div>{children}</div>,
}))

jest.mock('../components/player/VideoPlayerModal/VideoPlayerModal.jsx', () => ({
  __esModule: true,
  default: () => null,
}))

jest.mock('../components/movie/MovieInfoModal/MovieInfoModal.jsx', () => ({
  __esModule: true,
  default: () => null,
}))

jest.mock('../hooks/useInfiniteMovies.js', () => ({
  useInfiniteMovies: jest.fn(),
}))

jest.mock('../hooks/useInfiniteScroll.js', () => ({
  useInfiniteScroll: jest.fn(),
}))

jest.mock('../hooks/useTmdb.js', () => ({
  useTmdb: jest.fn(),
}))

jest.mock('../services/auth/googleAuth.js', () => ({
  requestGoogleProfile: jest.fn(),
}))

jest.mock('../services/api/tmdbApi.js', () => ({
  fetchTrending: jest.fn(),
  fetchTopRatedMovies: jest.fn(),
  fetchNowPlayingMovies: jest.fn(),
  fetchPopularTvShows: jest.fn(),
  fetchAiringTodayTvShows: jest.fn(),
  fetchOnTheAirTvShows: jest.fn(),
  fetchPopularMovies: jest.fn(),
  fetchNowPlayingMoviesPage: jest.fn(),
  fetchUpcomingMovies: jest.fn(),
  searchMulti: jest.fn(),
}))

jest.mock('../services/api/api.js', () => ({
  fetchCatalogMovies: jest.fn(),
  fetchWatchlist: jest.fn(),
  addWatchlistItem: jest.fn(),
  deleteWatchlistItem: jest.fn(),
  removeWatchlistByMovieId: jest.fn(),
  fetchWatched: jest.fn(),
  addWatchedItem: jest.fn(),
  deleteWatchedItem: jest.fn(),
  removeWatchedByMovieId: jest.fn(),
}))

const { useInfiniteMovies } = require('../hooks/useInfiniteMovies.js')
const { useInfiniteScroll } = require('../hooks/useInfiniteScroll.js')
const { useTmdb } = require('../hooks/useTmdb.js')
const api = require('../services/api/api.js')

const MoviesPage = require('../pages/Movies/MoviesPage.jsx').default
const TvSeriesPage = require('../pages/TvSeries/TvSeriesPage.jsx').default
const HomePage = require('../pages/Home/HomePage.jsx').default
const AnimePage = require('../pages/Anime/AnimePage.jsx').default
const WatchlistPage2 = require('../pages/Watchlist/WatchlistPage2.jsx').default
const WatchedPage2 = require('../pages/Watched/WatchedPage2.jsx').default
const FavouritesPage = require('../pages/Favourites/FavouritesPage.jsx').default

const SAMPLE_ITEMS = [
  {
    id: 'm1',
    title: 'Alpha Action',
    year: '2020',
    rating: 7.2,
    genres: ['Action'],
    image: 'https://example.com/a.jpg',
  },
  {
    id: 'm2',
    title: 'Beta Sci-Fi',
    year: '2024',
    rating: 9.1,
    genres: ['Science-Fiction', 'Drama'],
    image: 'https://example.com/b.jpg',
  },
  {
    id: 'm3',
    title: 'Gamma Comedy',
    year: '2018',
    rating: 8.4,
    genres: ['Comedy'],
    image: 'https://example.com/c.jpg',
  },
]

function renderWithProviders(ui, initialEntries = ['/']) {
  const store = configureStore({
    reducer: { watchlist: watchlistReducer },
  })
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={initialEntries}>
        <ToastProvider>{ui}</ToastProvider>
      </MemoryRouter>
    </Provider>
  )
}

beforeAll(() => {
  global.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})

beforeEach(() => {
  jest.clearAllMocks()
  localStorage.clear()
  api.fetchCatalogMovies.mockResolvedValue([])
  api.fetchWatchlist.mockResolvedValue([])
  api.fetchWatched.mockResolvedValue([])
})

describe('filterSort utilities', () => {
  test('matchesGenre handles standard genres, aliases, TV Action & Adventure, and anime', () => {
    expect(matchesGenre({ genres: ['Action & Adventure'] }, 'Action')).toBe(true)
    expect(matchesGenre({ genres: ['Sci-Fi'] }, 'Science-Fiction')).toBe(true)
    expect(matchesGenre({ genres: ['Anime Series'] }, 'Animation')).toBe(true)
    expect(matchesGenre({ malId: 5114, genres: ['Drama'] }, 'Animation')).toBe(true)
    expect(matchesGenre({ genres: ['Drama'] }, 'Comedy')).toBe(false)
  })

  test('filterAndSortItems sorts by rating and release_date without mutating input', () => {
    const copy = [...SAMPLE_ITEMS]
    const byRating = filterAndSortItems(copy, { sortBy: 'rating' })
    expect(byRating.map((i) => i.id)).toEqual(['m2', 'm3', 'm1'])

    const byYear = filterAndSortItems(copy, { sortBy: 'release_date' })
    expect(byYear.map((i) => i.id)).toEqual(['m2', 'm1', 'm3'])

    const nestedRating = filterAndSortItems(
      [
        { id: '1', rating: { average: 6.5 }, genres: ['Drama'] },
        { id: '2', rating: { average: 8.9 }, genres: ['Drama'] },
      ],
      { genre: 'Drama', sortBy: 'rating' }
    )
    expect(nestedRating.map((i) => i.id)).toEqual(['2', '1'])
    expect(copy.map((i) => i.id)).toEqual(['m1', 'm2', 'm3'])
  })

  test('dedupeItemsById removes duplicate IDs while preserving order', () => {
    const deduped = dedupeItemsById([
      { id: 'a', title: 'First' },
      { id: 'b', title: 'Second' },
      { id: 'a', title: 'Duplicate' },
    ])
    expect(deduped.map((i) => i.title)).toEqual(['First', 'Second'])
  })
})

describe('Filter & Sort across all existing pages', () => {
  test('MoviesPage keeps existing FilterSortBar behavior', async () => {
    const user = userEvent.setup()
    useInfiniteMovies.mockReturnValue({
      movies: SAMPLE_ITEMS,
      loading: false,
      initialLoad: false,
      error: null,
      hasMore: false,
      isFallback: false,
      loadMore: jest.fn(),
      retry: jest.fn(),
      currentPage: 1,
      totalPages: 1,
    })

    renderWithProviders(<MoviesPage />)

    await user.selectOptions(screen.getByLabelText('Genre'), 'Science-Fiction')
    expect(screen.getByText('Beta Sci-Fi')).toBeInTheDocument()
    expect(screen.queryByText('Alpha Action')).not.toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Genre'), 'Animation')
    expect(screen.getByText(/no movies match the selected filters/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /clear all filters/i }))
    expect(screen.getByText('Alpha Action')).toBeInTheDocument()
    expect(screen.getByText('Gamma Comedy')).toBeInTheDocument()
  })

  test('TvSeriesPage filters (including Action & Adventure) and sorts TV series', async () => {
    const user = userEvent.setup()
    const tvItems = [
      { id: 'tv1', title: 'Hero Quest', year: '2021', rating: 7.5, genres: ['Action & Adventure'] },
      { id: 'tv2', title: 'Star Bound', year: '2025', rating: 9.2, genres: ['Science-Fiction'] },
      { id: 'tv3', title: 'Laugh Track', year: '2019', rating: 8.1, genres: ['Comedy'] },
    ]
    useInfiniteScroll.mockReturnValue({
      items: tvItems,
      loading: false,
      initialLoad: false,
      error: null,
      hasMore: false,
      isFallback: false,
      loadMore: jest.fn(),
      retry: jest.fn(),
      currentPage: 1,
      totalPages: 1,
    })

    renderWithProviders(<TvSeriesPage />)

    await user.selectOptions(screen.getByLabelText('Genre'), 'Action')
    expect(screen.getByText('Hero Quest')).toBeInTheDocument()
    expect(screen.queryByText('Star Bound')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /clear all filters/i }))
    await user.selectOptions(screen.getByLabelText('Sort By'), 'rating')
    const grid = document.getElementById('tv-series-grid')
    const headings = within(grid).getAllByRole('heading', { level: 3 })
    expect(headings.map((h) => h.textContent)).toEqual([
      'Star Bound',
      'Laugh Track',
      'Hero Quest',
    ])
  })

  test('HomePage filters and sorts carousels, discover grid, and filter-list view', async () => {
    const user = userEvent.setup()
    useTmdb.mockReturnValue({
      data: SAMPLE_ITEMS,
      loading: false,
      isFallback: false,
    })
    useInfiniteScroll.mockReturnValue({
      items: SAMPLE_ITEMS,
      loading: false,
      initialLoad: false,
      hasMore: false,
      isFallback: false,
      loadMore: jest.fn(),
    })

    renderWithProviders(<HomePage />, ['/home'])

    await user.selectOptions(screen.getByLabelText('Genre'), 'Comedy')
    expect(screen.getAllByText('Gamma Comedy').length).toBeGreaterThan(0)
    expect(screen.queryByText('Alpha Action')).not.toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Genre'), 'Animation')
    expect(screen.getByText(/no titles match the selected filters/i)).toBeInTheDocument()
  })

  test('HomePage filter-list route (?genre=Drama) supports FilterSortBar', async () => {
    const user = userEvent.setup()
    useTmdb.mockReturnValue({ data: [], loading: false, isFallback: false })
    useInfiniteScroll.mockReturnValue({
      items: [],
      loading: false,
      initialLoad: false,
      hasMore: false,
      isFallback: false,
      loadMore: jest.fn(),
    })

    renderWithProviders(<HomePage />, ['/home?genre=Drama'])

    expect(screen.getByText('Genre: Drama')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Genre'), 'Comedy')
    expect(screen.getByRole('button', { name: /clear all filters/i })).toBeInTheDocument()
  })

  test('AnimePage filters and sorts anime carousels', async () => {
    const user = userEvent.setup()
    renderWithProviders(<AnimePage />)

    expect(screen.getByText(/romance anime/i)).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Genre'), 'Science-Fiction')
    expect(screen.getAllByText('Steins;Gate').length).toBeGreaterThan(0)
    expect(screen.queryByText(/romance anime/i)).not.toBeInTheDocument()
    expect(screen.queryByText('Your Lie in April')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /clear all filters/i }))
    expect(screen.getByText(/romance anime/i)).toBeInTheDocument()
  })

  test('WatchlistPage2 supports FilterSortBar while keeping search and header sort', async () => {
    const user = userEvent.setup()
    api.fetchCatalogMovies.mockResolvedValue(SAMPLE_ITEMS)
    api.fetchWatchlist.mockResolvedValue([
      { id: 'w1', userId: 'u1', movieId: 'm1', addedAt: '2026-12-09' },
      { id: 'w2', userId: 'u1', movieId: 'm2', addedAt: '2026-12-09' },
    ])

    renderWithProviders(<WatchlistPage2 />)

    expect(await screen.findByText('Alpha Action')).toBeInTheDocument()
    expect(screen.getByText('Beta Sci-Fi')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Genre'), 'Science-Fiction')
    expect(screen.getByText('Beta Sci-Fi')).toBeInTheDocument()
    expect(screen.queryByText('Alpha Action')).not.toBeInTheDocument()
  })

  test('WatchedPage2 supports FilterSortBar while keeping search and header sort', async () => {
    const user = userEvent.setup()
    api.fetchCatalogMovies.mockResolvedValue(SAMPLE_ITEMS)
    api.fetchWatched.mockResolvedValue([
      { id: 'wd1', userId: 'u1', movieId: 'm1', watchedAt: '2026-12-09' },
      { id: 'wd2', userId: 'u1', movieId: 'm3', watchedAt: '2026-12-10' },
    ])

    renderWithProviders(<WatchedPage2 />)

    expect(await screen.findByText('Alpha Action')).toBeInTheDocument()
    expect(screen.getByText('Gamma Comedy')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Genre'), 'Comedy')
    expect(screen.getByText('Gamma Comedy')).toBeInTheDocument()
    expect(screen.queryByText('Alpha Action')).not.toBeInTheDocument()
  })

  test('FavouritesPage renders FilterSortBar and filters/sorts liked movies', async () => {
    const user = userEvent.setup()
    localStorage.setItem('filmoria_likes', JSON.stringify(SAMPLE_ITEMS))

    renderWithProviders(<FavouritesPage />)

    expect(screen.getByText('Alpha Action')).toBeInTheDocument()
    expect(screen.getByText('Gamma Comedy')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Genre'), 'Action')
    expect(screen.getByText('Alpha Action')).toBeInTheDocument()
    expect(screen.queryByText('Gamma Comedy')).not.toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Genre'), 'Animation')
    expect(screen.getByText(/no favourites match the selected filters/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /clear all filters/i }))
    expect(screen.getByText('Beta Sci-Fi')).toBeInTheDocument()
  })
})
