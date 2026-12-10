import { createContext, useContext, useState, useCallback, useMemo } from 'react'
import ToastContainer from './ToastContainer.jsx'

const ToastContext = createContext(null)
const DEFAULT_DURATION = 3800
const MAX_TOASTS = 5

let nextToastId = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const clear = useCallback(() => {
    setToasts([])
  }, [])

  const addToast = useCallback((message, options = {}) => {
    const id = ++nextToastId
    const newToast = {
      id,
      message,
      title: null,
      icon: null,
      ...options,
      type: options.type || 'info',
      duration: options.duration ?? DEFAULT_DURATION,
    }

    setToasts((prev) => [...prev.slice(-(MAX_TOASTS - 1)), newToast])
    return id
  }, [])

  const toast = useMemo(() => {
    const fn = (message, options) => addToast(message, options)

    for (const type of ['success', 'info', 'warning', 'error']) {
      fn[type] = (message, options = {}) => addToast(message, { ...options, type })
    }

    fn.addedToWatchlist = (title, options = {}) =>
      addToast(`Added '${title}' to your Watchlist`, {
        title: 'Watchlist Updated',
        ...options,
        type: 'watchlist',
      })

    fn.markedAsWatched = (title, options = {}) =>
      addToast(`Marked '${title}' as Watched`, {
        title: 'Watch History Updated',
        ...options,
        type: 'watched',
      })

    fn.reviewSubmitted = (title = null, options = {}) =>
      addToast(
        title ? `Review for '${title}' submitted successfully` : 'Review submitted successfully',
        {
          title: 'Review Saved',
          ...options,
          type: 'review',
        }
      )

    fn.watchlist = fn.addedToWatchlist
    fn.watched = fn.markedAsWatched
    fn.review = fn.reviewSubmitted
    fn.dismiss = dismiss
    fn.clear = clear

    return fn
  }, [addToast, dismiss, clear])

  const contextValue = useMemo(
    () => ({
      toast,
      showToast: toast,
      dismissToast: dismiss,
      clearToasts: clear,
    }),
    [toast, dismiss, clear]
  )

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a <ToastProvider>')
  }
  return context
}

export default ToastContext
