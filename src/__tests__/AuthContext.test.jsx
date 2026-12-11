import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthProvider, useAuth } from '../context/AuthContext.jsx'
import * as localAuth from '../services/auth/localAuth.js'
import * as googleAuth from '../services/auth/googleAuth.js'

jest.mock('../services/auth/localAuth.js', () => ({
  getSession: jest.fn(),
  signIn: jest.fn(),
  signUp: jest.fn(),
  signOut: jest.fn(),
  resetPassword: jest.fn(),
  updateProfile: jest.fn(),
  signInWithGoogleUser: jest.fn(),
}))

jest.mock('../services/auth/googleAuth.js', () => ({
  requestGoogleProfile: jest.fn(),
}))

jest.mock('../services/api/api.js', () => ({
  syncUserToDb: jest.fn(() => Promise.resolve(null)),
}))

function AuthTestHarness() {
  const { user, isAuthenticated, error, signIn, signUp, signOut, signInWithGoogle } = useAuth()

  return (
    <div>
      <p data-testid="auth-status">{isAuthenticated ? 'signed-in' : 'signed-out'}</p>
      <p data-testid="user-name">{user?.name || 'none'}</p>
      {error && <p role="alert">{error}</p>}

      <button onClick={() => signIn('alex@movieverse.com', 'secret123')}>Sign In</button>
      <button onClick={() => signUp('new@movieverse.com', 'secret123', 'NewUser')}>Sign Up</button>
      <button onClick={() => signOut()}>Sign Out</button>
      <button onClick={() => signInWithGoogle()}>Google Sign In</button>
    </div>
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    localAuth.getSession.mockReturnValue({
      userId: 'u1',
      email: 'piyush@movieverse.com',
      name: 'Piyush',
      token: 'tok-1',
    })
  })

  test('provides initial authenticated user from session', () => {
    render(
      <AuthProvider>
        <AuthTestHarness />
      </AuthProvider>
    )

    expect(screen.getByTestId('auth-status')).toHaveTextContent('signed-in')
    expect(screen.getByTestId('user-name')).toHaveTextContent('Piyush')
  })

  test('signIn updates user and signOut clears session', async () => {
    const user = userEvent.setup()
    localAuth.signIn.mockReturnValue({
      session: { userId: 'u2', email: 'alex@movieverse.com', name: 'Alex', token: 'tok-2' },
      error: null,
    })

    render(
      <AuthProvider>
        <AuthTestHarness />
      </AuthProvider>
    )

    await user.click(screen.getByRole('button', { name: 'Sign In' }))
    expect(screen.getByTestId('user-name')).toHaveTextContent('Alex')

    await user.click(screen.getByRole('button', { name: 'Sign Out' }))
    expect(localAuth.signOut).toHaveBeenCalled()
    expect(screen.getByTestId('auth-status')).toHaveTextContent('signed-out')
    expect(screen.getByTestId('user-name')).toHaveTextContent('none')
  })

  test('shows error when signIn fails', async () => {
    const user = userEvent.setup()
    localAuth.signIn.mockReturnValue({ session: null, error: 'Incorrect password.' })

    render(
      <AuthProvider>
        <AuthTestHarness />
      </AuthProvider>
    )

    await user.click(screen.getByRole('button', { name: 'Sign In' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Incorrect password.')
  })

  test('signUp registers and signs in a new user', async () => {
    const user = userEvent.setup()
    localAuth.signUp.mockReturnValue({
      session: { userId: 'u3', email: 'new@movieverse.com', name: 'NewUser', token: 'tok-3' },
      error: null,
    })

    render(
      <AuthProvider>
        <AuthTestHarness />
      </AuthProvider>
    )

    await user.click(screen.getByRole('button', { name: 'Sign Up' }))
    expect(localAuth.signUp).toHaveBeenCalledWith('new@movieverse.com', 'secret123', 'NewUser')
    expect(screen.getByTestId('user-name')).toHaveTextContent('NewUser')
  })

  test('signInWithGoogle fetches Google profile and saves session', async () => {
    const user = userEvent.setup()
    const googleProfile = { sub: 'g-1', email: 'g@gmail.com', name: 'Google User', avatar: null }
    googleAuth.requestGoogleProfile.mockResolvedValue(googleProfile)
    localAuth.signInWithGoogleUser.mockReturnValue({
      session: { userId: 'google-g-1', email: 'g@gmail.com', name: 'Google User', token: 'tok-g' },
      error: null,
    })

    render(
      <AuthProvider>
        <AuthTestHarness />
      </AuthProvider>
    )

    await user.click(screen.getByRole('button', { name: 'Google Sign In' }))

    await waitFor(() => {
      expect(googleAuth.requestGoogleProfile).toHaveBeenCalled()
      expect(localAuth.signInWithGoogleUser).toHaveBeenCalledWith(googleProfile)
      expect(screen.getByTestId('user-name')).toHaveTextContent('Google User')
    })
  })
})
