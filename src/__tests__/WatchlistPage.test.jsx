import '@testing-library/jest-dom'
import { TextEncoder, TextDecoder } from 'node:util'
if (!global.TextEncoder) global.TextEncoder = TextEncoder
if (!global.TextDecoder) global.TextDecoder = TextDecoder

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { configureStore } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import watchlistReducer from '../store/slices/watchlistSlice.js'
import { ToastProvider } from '../components/common/Toast/ToastContext.jsx'
import WatchlistPage2 from '../pages/Watchlist/WatchlistPage2.jsx'
import MovieCard from '../components/movie/MovieCard/MovieCard.jsx'
import * as api from '../services/api/api.js'

// Keep page tests focused on Watchlist UI without navbar/chatbot side-effects
jest.mock('../components/layout/DashboardLayout/DashboardLayout.jsx', () => ({
  __esModule: true,
  default: ({ children }) => <div>{children}</div>,
}))

jest.mock('../services/auth/googleAuth.js', () => ({
  requestGoogleProfile: jest.fn(),
  isGoogleOAuthConfigured: jest.fn(() => false),
  getGoogleClientId: jest.fn(() => ''),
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

function renderWithStore(ui) {
  const store = configureStore({
    reducer: { watchlist: watchlistReducer },
  })

  return render(
    <Provider store={store}>
      <MemoryRouter>
        <ToastProvider>{ui}</ToastProvider>
      </MemoryRouter>
    </Provider>
  )
}

const sampleCatalog = [
  {
    id: '2',
    title: 'Person of Interest',
    rating: 8.8,
    genres: ['Action', 'Crime'],
    poster: '/images/posters/2-person-of-interest.jpg',
  },
  {
    id: '5',
    title: 'True Detective',
    rating: 8.1,
    genres: ['Drama', 'Crime'],
    poster: '/images/posters/5-true-detective.jpg',
  },
]

const sampleWatchlistRecords = [
  { id: 'w1', userId: 'u1', movieId: '2', addedAt: '2026-12-09' },
  { id: 'w2', userId: 'u1', movieId: '5', addedAt: '2026-12-09' },
]

describe('Watchlist CRUD UI', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    localStorage.clear()
    api.fetchCatalogMovies.mockResolvedValue(sampleCatalog)
    api.fetchWatched.mockResolvedValue([])
  })

  test('shows loading state and then renders watchlist shows from JSON Server', async () => {
    let resolveWatchlist
    api.fetchWatchlist.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveWatchlist = resolve
        })
    )

    renderWithStore(<WatchlistPage2 />)

    // Loading state is visible while request is pending
    expect(screen.getByText(/loading your watchlist from server/i)).toBeInTheDocument()

    // Resolve API call
    resolveWatchlist(sampleWatchlistRecords)

    expect(await screen.findByText('Person of Interest')).toBeInTheDocument()
    expect(screen.getByText('True Detective')).toBeInTheDocument()
    expect(screen.getByText('2 shows saved')).toBeInTheDocument()
  })

  test('shows error banner and reloads watchlist when Retry is clicked', async () => {
    const user = userEvent.setup()
    api.fetchWatchlist
      .mockRejectedValueOnce(new Error('Unable to reach JSON Server at http://localhost:5000'))
      .mockResolvedValueOnce([sampleWatchlistRecords[0]])

    renderWithStore(<WatchlistPage2 />)

    // Error state appears
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /unable to reach json server/i
    )

    // Click Retry and verify data loads
    await user.click(screen.getByRole('button', { name: /retry/i }))

    expect(await screen.findByText('Person of Interest')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('adds a movie to watchlist from MovieCard (Create)', async () => {
    const user = userEvent.setup()
    api.fetchWatchlist.mockResolvedValue([])
    api.addWatchlistItem.mockResolvedValue({
      id: 'w-new',
      userId: 'u1',
      movieId: 'tmdb-550',
      addedAt: '2026-12-12',
      movie: {
        id: 'tmdb-550',
        title: 'Fight Club',
        rating: 8.4,
        genres: ['Drama'],
      },
    })

    const tmdbMovie = {
      id: 'tmdb-550',
      title: 'Fight Club',
      rating: 8.4,
      genres: ['Drama'],
      source: 'tmdb',
      mediaType: 'movie',
    }

    renderWithStore(<MovieCard movie={tmdbMovie} />)

    const addBtn = await screen.findByRole('button', { name: /add to watchlist/i })
    await user.click(addBtn)

    await waitFor(() => {
      expect(api.addWatchlistItem).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'u1',
          movieId: 'tmdb-550',
        })
      )
    })

    expect(
      await screen.findByRole('button', { name: /remove from watchlist/i })
    ).toBeInTheDocument()
  })

  test('removes a show from watchlist and shows empty state when last item is removed (Delete)', async () => {
    const user = userEvent.setup()
    api.fetchWatchlist.mockResolvedValue([sampleWatchlistRecords[0]])
    api.deleteWatchlistItem.mockResolvedValue({})

    renderWithStore(<WatchlistPage2 />)

    expect(await screen.findByText('Person of Interest')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove Person of Interest' }))

    await waitFor(() => {
      expect(api.deleteWatchlistItem).toHaveBeenCalledWith('w1')
    })

    expect(screen.queryByText('Person of Interest')).not.toBeInTheDocument()
    expect(await screen.findByText(/your watchlist is empty/i)).toBeInTheDocument()
  })

  test('marks a watchlist show as watched and removes it from watchlist', async () => {
    const user = userEvent.setup()
    api.fetchWatchlist.mockResolvedValue([sampleWatchlistRecords[0]])
    api.addWatchedItem.mockResolvedValue({
      id: 'wd-new',
      userId: 'u1',
      movieId: '2',
      watchedAt: '2026-12-12',
    })
    api.deleteWatchlistItem.mockResolvedValue({})

    renderWithStore(<WatchlistPage2 />)

    expect(await screen.findByText('Person of Interest')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Mark Person of Interest as watched' })
    )

    await waitFor(() => {
      expect(api.addWatchedItem).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'u1', movieId: '2' })
      )
      expect(api.deleteWatchlistItem).toHaveBeenCalledWith('w1')
    })

    expect(screen.queryByText('Person of Interest')).not.toBeInTheDocument()
  })

  test('filters watchlist items by search query', async () => {
    const user = userEvent.setup()
    api.fetchWatchlist.mockResolvedValue(sampleWatchlistRecords)

    renderWithStore(<WatchlistPage2 />)

    expect(await screen.findByText('Person of Interest')).toBeInTheDocument()
    expect(screen.getByText('True Detective')).toBeInTheDocument()

    const searchInput = screen.getByLabelText(/search watchlist/i)
    await user.type(searchInput, 'True')

    expect(screen.getByText('True Detective')).toBeInTheDocument()
    expect(screen.queryByText('Person of Interest')).not.toBeInTheDocument()
  })
})
