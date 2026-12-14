import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MovieInfoModal from './MovieInfoModal.jsx'

// Mock reviews section so modal tests stay simple and focused
jest.mock('../../reviews/MovieReviewsSection/MovieReviewsSection.jsx', () => ({
  __esModule: true,
  default: () => <div>Movie Reviews</div>,
}))

// Mock watchlist context hook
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
  id: '202',
  title: 'Interstellar',
  rating: 8.7,
  year: '2014',
  duration: '2h 49m',
  ageRating: 'PG-13',
  genres: ['Adventure', 'Drama', 'Sci-Fi'],
  description: 'A team of explorers travel through a wormhole in space.',
  image: 'https://example.com/interstellar.jpg',
}

describe('MovieInfoModal', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('displays the correct movie title and details', () => {
    render(
      <MovieInfoModal isOpen={true} onClose={jest.fn()} movie={sampleMovie} />
    )

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/interstellar/i)).toBeInTheDocument()
    expect(screen.getByText('2014')).toBeInTheDocument()
    expect(screen.getByText('2h 49m')).toBeInTheDocument()
    expect(screen.getByText('Adventure')).toBeInTheDocument()
    expect(screen.getByText(sampleMovie.description)).toBeInTheDocument()
  })

  test('is not displayed when isOpen is false', () => {
    render(
      <MovieInfoModal isOpen={false} onClose={jest.fn()} movie={sampleMovie} />
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  test('Close button closes the modal', async () => {
    const user = userEvent.setup()
    const handleClose = jest.fn()

    render(
      <MovieInfoModal isOpen={true} onClose={handleClose} movie={sampleMovie} />
    )

    await user.click(screen.getByRole('button', { name: 'Close info panel' }))

    expect(handleClose).toHaveBeenCalledTimes(1)
  })

  test('pressing Escape closes the modal', async () => {
    const user = userEvent.setup()
    const handleClose = jest.fn()

    render(
      <MovieInfoModal isOpen={true} onClose={handleClose} movie={sampleMovie} />
    )

    await user.keyboard('{Escape}')

    expect(handleClose).toHaveBeenCalledTimes(1)
  })

  test('Add to Watchlist button works', async () => {
    const user = userEvent.setup()

    render(
      <MovieInfoModal isOpen={true} onClose={jest.fn()} movie={sampleMovie} />
    )

    await user.click(screen.getByRole('button', { name: 'Add to Watchlist' }))

    expect(mockToggleWatchlist).toHaveBeenCalledWith(sampleMovie)
  })
})
