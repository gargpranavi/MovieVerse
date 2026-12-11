import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MovieReviewsSection from '../components/reviews/MovieReviewsSection/MovieReviewsSection.jsx'
import * as api from '../services/api/api.js'

jest.mock('../context/index.js', () => ({
  useAuth: () => ({
    user: { id: 'u1', name: 'Piyush', displayName: 'Piyush' },
  }),
}))

const mockToast = {
  success: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
}

jest.mock('../components/common/Toast/index.js', () => ({
  useToast: () => ({ toast: mockToast }),
}))

jest.mock('../services/api/api.js', () => ({
  fetchMovieReviews: jest.fn(),
  createMovieReview: jest.fn(),
  updateMovieReview: jest.fn(),
  deleteMovieReview: jest.fn(),
}))

const sampleReviews = [
  {
    id: 'r1',
    movieId: '2',
    userId: 'u1',
    userName: 'Piyush',
    rating: 5,
    comment: 'Smart sci-fi thriller!',
    createdAt: '2026-12-09',
  },
]

describe('MovieReviewsSection', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('loads and displays reviews for the movie', async () => {
    api.fetchMovieReviews.mockResolvedValue(sampleReviews)

    render(<MovieReviewsSection movieId="2" />)

    expect(await screen.findByText('Smart sci-fi thriller!')).toBeInTheDocument()
    expect(screen.getByText('1 review')).toBeInTheDocument()
    expect(api.fetchMovieReviews).toHaveBeenCalledWith('2')
  })

  test('shows error and retries loading reviews when Retry is clicked', async () => {
    const user = userEvent.setup()
    api.fetchMovieReviews
      .mockRejectedValueOnce(new Error('JSON Server offline'))
      .mockResolvedValueOnce(sampleReviews)

    render(<MovieReviewsSection movieId="2" />)

    expect(await screen.findByText('JSON Server offline')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Smart sci-fi thriller!')).toBeInTheDocument()
  })

  test('posts a new review with rating and comment', async () => {
    const user = userEvent.setup()
    api.fetchMovieReviews.mockResolvedValue([])
    api.createMovieReview.mockResolvedValue({
      id: 'r2',
      movieId: '2',
      userId: 'u1',
      userName: 'Piyush',
      rating: 4,
      comment: 'Really enjoyed it!',
      createdAt: '2026-12-10',
    })

    render(<MovieReviewsSection movieId="2" />)

    expect(await screen.findByText(/no reviews yet/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '4 stars' }))
    await user.type(
      screen.getByPlaceholderText(/share what you thought/i),
      'Really enjoyed it!'
    )
    await user.click(screen.getByRole('button', { name: 'Post Review' }))

    await waitFor(() => {
      expect(api.createMovieReview).toHaveBeenCalledWith({
        movieId: '2',
        userId: 'u1',
        userName: 'Piyush',
        rating: 4,
        comment: 'Really enjoyed it!',
      })
    })
    expect(await screen.findByText('Really enjoyed it!')).toBeInTheDocument()
    expect(mockToast.success).toHaveBeenCalledWith('Review posted!')
  })

  test('edits and deletes an existing review owned by the user', async () => {
    const user = userEvent.setup()
    api.fetchMovieReviews.mockResolvedValue(sampleReviews)
    api.updateMovieReview.mockResolvedValue({
      ...sampleReviews[0],
      comment: 'Updated review text',
    })
    api.deleteMovieReview.mockResolvedValue(null)

    render(<MovieReviewsSection movieId="2" />)

    expect(await screen.findByText('Smart sci-fi thriller!')).toBeInTheDocument()

    // Edit
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    const editBox = screen.getByDisplayValue('Smart sci-fi thriller!')
    await user.clear(editBox)
    await user.type(editBox, 'Updated review text')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Updated review text')).toBeInTheDocument()
    expect(api.updateMovieReview).toHaveBeenCalledWith('r1', {
      rating: 5,
      comment: 'Updated review text',
    })

    // Delete
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => {
      expect(api.deleteMovieReview).toHaveBeenCalledWith('r1')
      expect(screen.queryByText('Updated review text')).not.toBeInTheDocument()
    })
  })
})
