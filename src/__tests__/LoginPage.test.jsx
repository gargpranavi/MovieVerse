import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LoginPage from '../pages/Login/LoginPage.jsx'
import { useAuthContext } from '../hooks/useAuthContext.js'

const mockNavigate = jest.fn()

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ state: null }),
}))

jest.mock('../hooks/useAuthContext.js', () => ({
  useAuthContext: jest.fn(),
}))

describe('LoginPage Auth Forms', () => {
  const mockSignIn = jest.fn()
  const mockSignUp = jest.fn()
  const mockSignInWithGoogle = jest.fn()
  const mockUpdatePassword = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    localStorage.clear()
    useAuthContext.mockReturnValue({
      session: null,
      loading: false,
      signIn: mockSignIn,
      signUp: mockSignUp,
      signInWithGoogle: mockSignInWithGoogle,
      updatePassword: mockUpdatePassword,
    })
  })

  test('renders Sign In form and Google OAuth button', () => {
    render(<LoginPage />)

    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument()
  })

  test('switches between Sign In, Sign Up, and Forgot Password modes', async () => {
    const user = userEvent.setup()
    render(<LoginPage />)

    await user.click(screen.getByRole('tab', { name: /sign up/i }))
    expect(screen.getByLabelText(/^confirm password$/i)).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /sign in/i }))
    await user.click(screen.getByRole('button', { name: /forgot password\?/i }))
    expect(screen.getByLabelText(/^new password$/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /back to sign in/i })).toBeInTheDocument()
  })

  test('submits Sign In form with email and password', async () => {
    const user = userEvent.setup()
    mockSignIn.mockResolvedValue({ success: true })

    render(<LoginPage />)

    await user.type(screen.getByLabelText(/email address/i), 'piyush@movieverse.com')
    await user.type(screen.getByLabelText(/^password$/i), 'secret123')
    await user.click(screen.getByRole('button', { name: /^sign in$/i }))

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith('piyush@movieverse.com', 'secret123')
    })
  })

  test('displays error alert when signIn fails', async () => {
    const user = userEvent.setup()
    mockSignIn.mockResolvedValue({ success: false, error: 'Incorrect password.' })

    render(<LoginPage />)

    await user.type(screen.getByLabelText(/email address/i), 'piyush@movieverse.com')
    await user.type(screen.getByLabelText(/^password$/i), 'wrongpass')
    await user.click(screen.getByRole('button', { name: /^sign in$/i }))

    expect(await screen.findByText('Incorrect password.')).toBeInTheDocument()
  })

  test('calls signInWithGoogle when Continue with Google is clicked', async () => {
    const user = userEvent.setup()
    mockSignInWithGoogle.mockResolvedValue({ success: true })

    render(<LoginPage />)

    await user.click(screen.getByRole('button', { name: /continue with google/i }))

    await waitFor(() => {
      expect(mockSignInWithGoogle).toHaveBeenCalled()
    })
  })
})
