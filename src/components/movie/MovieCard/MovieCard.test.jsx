import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MovieCard from './MovieCard.jsx'

// Mock useNavigate so we can check page navigation
const mockNavigate = jest.fn()
jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}))

// Mock watchlist actions and state
const mockToggleWatchlist = jest.fn()
const mockToggleWatched = jest.fn()
jest.mock('../../../context/index.js', () => ({
  useWatchlist: () => ({
    isInWatchlist: () => false,
    isWatched: () => false,
    toggleWatchlist: mockToggleWatchlist,
    toggleWatched: mockToggleWatched,
  }),
}))

// Mock toast notifications
jest.mock('../../common/Toast/index.js', () => ({
  useToast: () => ({
    toast: {
      addedToWatchlist: jest.fn(),
      markedAsWatched: jest.fn(),
      info: jest.fn(),
    },
  }),
}))

const sampleMovie = {
  id: '101',
  title: 'Inception',
  image: 'https://example.com/inception.jpg',
  genres: ['Action', 'Sci-Fi'],
  ageRating: 'PG-13',
  duration: '2h 28m',
}

describe('MovieCard', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    localStorage.clear()
  })

  test('displays the movie title', () => {
    render(<MovieCard movie={sampleMovie} />)

    expect(screen.getByText('Inception')).toBeInTheDocument()
  })

  test('displays the movie poster', () => {
    render(<MovieCard movie={sampleMovie} />)

    const poster = screen.getByAltText('Inception')
    expect(poster).toBeInTheDocument()
    expect(poster).toHaveAttribute('src', sampleMovie.image)
  })

  test('Add to Watchlist button works', async () => {
    const user = userEvent.setup()
    render(<MovieCard movie={sampleMovie} />)

    const watchlistBtn = screen.getByRole('button', { name: 'Add to Watchlist' })
    await user.click(watchlistBtn)

    expect(mockToggleWatchlist).toHaveBeenCalledWith(sampleMovie)
  })

  test('Mark as Watched button works', async () => {
    const user = userEvent.setup()
    render(<MovieCard movie={sampleMovie} />)

    const watchedBtn = screen.getByRole('button', { name: 'Mark as Watched' })
    await user.click(watchedBtn)

    expect(mockToggleWatched).toHaveBeenCalledWith(sampleMovie)
  })

  test('clicking the card navigates to the correct movie page', async () => {
    const user = userEvent.setup()
    render(<MovieCard movie={sampleMovie} />)

    // Clicking the movie title clicks inside the card container
    await user.click(screen.getByText('Inception'))

    expect(mockNavigate).toHaveBeenCalledWith('/movie/101')
  })
})
