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
import WatchedPage2 from '../pages/Watched/WatchedPage2.jsx'
import MovieCard from '../components/movie/MovieCard/MovieCard.jsx'
import * as api from '../services/api/api.js'

// Keep page tests focused on Watched UI without navbar/chatbot side-effects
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
    id: '1',
    title: 'Under the Dome',
    rating: 6.6,
    genres: ['Drama', 'Science-Fiction'],
    poster: '/images/posters/1-under-the-dome.jpg',
  },
  {
    id: '4',
    title: 'Arrow',
    rating: 7.4,
    genres: ['Action', 'Drama'],
    poster: '/images/posters/4-arrow.jpg',
  },
]

const sampleWatchedRecords = [
  { id: 'wd1', userId: 'u1', movieId: '1', watchedAt: '2026-12-09' },
  { id: 'wd2', userId: 'u1', movieId: '4', watchedAt: '2026-12-10' },
]

describe('Watched CRUD UI', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    localStorage.clear()
    api.fetchCatalogMovies.mockResolvedValue(sampleCatalog)
    api.fetchWatchlist.mockResolvedValue([])
  })

  test('shows loading state and then renders watched shows from JSON Server', async () => {
    let resolveWatched
    api.fetchWatched.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveWatched = resolve
        })
    )

    renderWithStore(<WatchedPage2 />)

    expect(screen.getByText(/loading your watched history from server/i)).toBeInTheDocument()

    resolveWatched(sampleWatchedRecords)

    expect(await screen.findByText('Under the Dome')).toBeInTheDocument()
    expect(screen.getByText('Arrow')).toBeInTheDocument()
    expect(screen.getByText('2 shows watched')).toBeInTheDocument()
  })

  test('shows error banner and reloads watched list when Retry is clicked', async () => {
    const user = userEvent.setup()
    api.fetchWatched
      .mockRejectedValueOnce(new Error('Unable to reach JSON Server at http://localhost:5000'))
      .mockResolvedValueOnce([sampleWatchedRecords[0]])

    renderWithStore(<WatchedPage2 />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /unable to reach json server/i
    )

    await user.click(screen.getByRole('button', { name: /retry/i }))

    expect(await screen.findByText('Under the Dome')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('marks a movie as watched from MovieCard (Create)', async () => {
    const user = userEvent.setup()
    api.fetchWatched.mockResolvedValue([])
    api.addWatchedItem.mockResolvedValue({
      id: 'wd-new',
      userId: 'u1',
      movieId: 'tmdb-27205',
      watchedAt: '2026-12-12',
      movie: {
        id: 'tmdb-27205',
        title: 'Inception',
        rating: 8.8,
        genres: ['Action', 'Sci-Fi'],
      },
    })

    const tmdbMovie = {
      id: 'tmdb-27205',
      title: 'Inception',
      rating: 8.8,
      genres: ['Action', 'Sci-Fi'],
      source: 'tmdb',
      mediaType: 'movie',
    }

    renderWithStore(<MovieCard movie={tmdbMovie} />)

    const watchedBtn = await screen.findByRole('button', { name: 'Mark as Watched' })
    await user.click(watchedBtn)

    await waitFor(() => {
      expect(api.addWatchedItem).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'u1',
          movieId: 'tmdb-27205',
        })
      )
    })

    expect(
      await screen.findByRole('button', { name: 'Marked as Watched' })
    ).toBeInTheDocument()
  })

  test('removes a show from watched list and shows empty state (Delete)', async () => {
    const user = userEvent.setup()
    api.fetchWatched.mockResolvedValue([sampleWatchedRecords[0]])
    api.deleteWatchedItem.mockResolvedValue({})

    renderWithStore(<WatchedPage2 />)

    expect(await screen.findByText('Under the Dome')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove Under the Dome' }))

    await waitFor(() => {
      expect(api.deleteWatchedItem).toHaveBeenCalledWith('wd1')
    })

    expect(screen.queryByText('Under the Dome')).not.toBeInTheDocument()
    expect(await screen.findByText(/nothing watched yet/i)).toBeInTheDocument()
  })

  test('moves a watched show back to watchlist', async () => {
    const user = userEvent.setup()
    api.fetchWatched.mockResolvedValue([sampleWatchedRecords[1]])
    api.deleteWatchedItem.mockResolvedValue({})
    api.addWatchlistItem.mockResolvedValue({
      id: 'w-moved',
      userId: 'u1',
      movieId: '4',
      addedAt: '2026-12-12',
    })

    renderWithStore(<WatchedPage2 />)

    expect(await screen.findByText('Arrow')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Move Arrow back to Watchlist' }))

    await waitFor(() => {
      expect(api.deleteWatchedItem).toHaveBeenCalledWith('wd2')
      expect(api.addWatchlistItem).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'u1', movieId: '4' })
      )
    })

    expect(screen.queryByText('Arrow')).not.toBeInTheDocument()
  })

  test('filters watched shows by search query', async () => {
    const user = userEvent.setup()
    api.fetchWatched.mockResolvedValue(sampleWatchedRecords)

    renderWithStore(<WatchedPage2 />)

    expect(await screen.findByText('Under the Dome')).toBeInTheDocument()
    expect(screen.getByText('Arrow')).toBeInTheDocument()

    const searchInput = screen.getByLabelText(/search watched movies/i)
    await user.type(searchInput, 'Arrow')

    expect(screen.getByText('Arrow')).toBeInTheDocument()
    expect(screen.queryByText('Under the Dome')).not.toBeInTheDocument()
  })
})
