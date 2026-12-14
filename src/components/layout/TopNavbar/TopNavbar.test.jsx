import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// React Router v7 needs TextEncoder before it is loaded in Jest's jsdom environment
const { TextEncoder, TextDecoder } = require('node:util')
if (!global.TextEncoder) global.TextEncoder = TextEncoder
if (!global.TextDecoder) global.TextDecoder = TextDecoder

const { MemoryRouter, Routes, Route } = require('react-router-dom')
const TopNavbar = require('./TopNavbar.jsx').default
const { searchMulti } = require('../../../services/api/tmdbApi.js')
const { searchAnime } = require('../../../services/api/animeApi.js')

// Mock TMDB and Anime API calls instead of hitting real servers
jest.mock('../../../services/api/tmdbApi.js', () => ({
  searchMulti: jest.fn(),
}))

jest.mock('../../../services/api/animeApi.js', () => ({
  searchAnime: jest.fn(),
}))

// Mock watchlist and auth context hooks needed by TopNavbar
jest.mock('../../../context/index.js', () => ({
  useWatchlist: () => ({
    watchlistCount: 0,
    watchedCount: 0,
  }),
  useAuth: () => ({
    user: { name: 'Savneet', email: 'savneet@movieverse.com' },
    signOut: jest.fn(),
  }),
}))

function renderNavbar() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <TopNavbar />
      <Routes>
        <Route path="/" element={<div>Home View</div>} />
        <Route path="/movie/:id" element={<div>Movie Details Page</div>} />
        <Route path="/anime/:id" element={<div>Anime Details Page</div>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('TopNavbar Search', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    searchMulti.mockResolvedValue({ success: true, data: [] })
    searchAnime.mockResolvedValue([])
  })

  test('search input accepts text', async () => {
    const user = userEvent.setup()
    renderNavbar()

    // Open the search bar and type a movie name
    await user.click(screen.getByRole('button', { name: 'Search' }))
    const input = screen.getByPlaceholderText('Search movies & shows...')
    await user.type(input, 'Inception')

    expect(input).toHaveValue('Inception')
  })

  test('loading message appears while searching', async () => {
    const user = userEvent.setup()

    // Keep the API promise pending so the loading state stays visible
    let resolveSearch
    searchMulti.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSearch = resolve
        })
    )

    renderNavbar()

    await user.click(screen.getByRole('button', { name: 'Search' }))
    await user.type(screen.getByPlaceholderText('Search movies & shows...'), 'Inception')

    expect(await screen.findByText(/searching tmdb & anime/i)).toBeInTheDocument()

    // Finish pending promise and wait for the loading state to clear cleanly
    resolveSearch({ success: true, data: [] })
    expect(await screen.findByText(/no results found/i)).toBeInTheDocument()
  })

  test('search results are displayed', async () => {
    const user = userEvent.setup()

    searchMulti.mockResolvedValue({
      success: true,
      data: [
        {
          id: 'tmdb-550',
          title: 'Fight Club',
          year: '1999',
          rating: 8.4,
          mediaType: 'movie',
        },
      ],
    })

    renderNavbar()

    await user.click(screen.getByRole('button', { name: 'Search' }))
    await user.type(screen.getByPlaceholderText('Search movies & shows...'), 'Fight Club')

    expect(await screen.findByText('Fight Club')).toBeInTheDocument()
  })

  test('no results message appears when there are no matches', async () => {
    const user = userEvent.setup()
    renderNavbar()

    await user.click(screen.getByRole('button', { name: 'Search' }))
    await user.type(
      screen.getByPlaceholderText('Search movies & shows...'),
      'xyznonexistent123'
    )

    expect(
      await screen.findByText(/no results found for "xyznonexistent123"/i)
    ).toBeInTheDocument()
  })

  test('clicking a search result navigates to the correct page', async () => {
    const user = userEvent.setup()

    searchMulti.mockResolvedValue({
      success: true,
      data: [
        {
          id: 'tmdb-550',
          title: 'Fight Club',
          year: '1999',
          rating: 8.4,
          mediaType: 'movie',
        },
      ],
    })

    renderNavbar()

    await user.click(screen.getByRole('button', { name: 'Search' }))
    await user.type(screen.getByPlaceholderText('Search movies & shows...'), 'Fight Club')

    const resultLink = await screen.findByText('Fight Club')
    await user.click(resultLink)

    expect(await screen.findByText('Movie Details Page')).toBeInTheDocument()
  })
})
