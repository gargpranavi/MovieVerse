/*
   MovieVerse – googleAuth.js
   Lightweight Google OAuth 2.0 helper using Google Identity Services (GIS).
*/

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo'

let gisLoadPromise = null

/** Returns the configured Google OAuth Client ID, or an empty string. */
export function getGoogleClientId() {
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()
}

/** True when a Google OAuth Client ID is configured in .env. */
export function isGoogleOAuthConfigured() {
  const id = getGoogleClientId()
  return Boolean(id && id !== 'your_google_client_id_here')
}

/** Dynamically loads the Google Identity Services script once. */
function loadGoogleScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In is only available in the browser.'))
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve()
  }
  if (gisLoadPromise) return gisLoadPromise

  gisLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      gisLoadPromise = null
      reject(new Error('Failed to load Google Sign-In script.'))
    }
    document.head.appendChild(script)
  })

  return gisLoadPromise
}

/**
 * Opens the Google OAuth popup and resolves with the user's basic profile:
 * { sub, email, name, avatar }
 */
export async function requestGoogleProfile() {
  if (!isGoogleOAuthConfigured()) {
    throw new Error('Google OAuth is not configured. Add VITE_GOOGLE_CLIENT_ID to .env.')
  }

  await loadGoogleScript()
  const clientId = getGoogleClientId()

  const accessToken = await new Promise((resolve, reject) => {
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'openid email profile',
      callback: (response) => {
        if (response?.error) {
          reject(new Error(response.error_description || 'Google sign-in was cancelled.'))
          return
        }
        if (!response?.access_token) {
          reject(new Error('No access token returned by Google.'))
          return
        }
        resolve(response.access_token)
      },
    })

    tokenClient.requestAccessToken({ prompt: 'select_account' })
  })

  const res = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) {
    throw new Error('Could not fetch Google user profile.')
  }

  const profile = await res.json()
  return {
    sub: profile.sub,
    email: profile.email,
    name: profile.name || profile.email?.split('@')[0] || 'MovieVerse User',
    avatar: profile.picture || null,
  }
}
