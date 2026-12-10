import { useState, useEffect, useRef, useCallback } from 'react'
import styles from './Toast.module.css'

const DEFAULT_DURATION = 3800

const TYPE_STYLES = {
  watchlist: styles.typeWatchlist,
  watched: styles.typeWatched,
  warning: styles.typeWarning,
  error: styles.typeError,
  info: styles.typeInfo,
  review: styles.typeSuccess,
  success: styles.typeSuccess,
}

const TYPE_ICONS = {
  watchlist: {
    filled: true,
    paths: <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />,
  },
  watched: {
    paths: (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  },
  review: {
    filled: true,
    paths: (
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    ),
  },
  info: {
    paths: (
      <>
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
      </>
    ),
  },
  warning: {
    paths: (
      <>
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </>
    ),
  },
  error: {
    paths: (
      <>
        <circle cx="12" cy="12" r="10" />
        <line x1="15" y1="9" x2="9" y2="15" />
        <line x1="9" y1="9" x2="15" y2="15" />
      </>
    ),
  },
  success: {
    strokeWidth: '2.5',
    paths: <polyline points="20 6 9 17 4 12" />,
  },
}

function ToastIcon({ type }) {
  const icon = TYPE_ICONS[type] || TYPE_ICONS.success
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={icon.filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={icon.filled ? '1' : icon.strokeWidth || '2'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icon.paths}
    </svg>
  )
}

export default function ToastItem({ toast, onDismiss }) {
  const duration = toast.duration || DEFAULT_DURATION
  const isPersistent = toast.duration === Infinity

  const [isDismissing, setIsDismissing] = useState(false)
  const [isPaused, setIsPaused] = useState(false)

  const timerRef = useRef(null)
  const startTimeRef = useRef(Date.now())
  const remainingRef = useRef(duration)

  const triggerDismiss = useCallback(() => {
    if (isDismissing) return
    setIsDismissing(true)
    setTimeout(() => onDismiss(toast.id), 300)
  }, [isDismissing, onDismiss, toast.id])

  useEffect(() => {
    if (isPersistent || isPaused || isDismissing) return

    startTimeRef.current = Date.now()
    timerRef.current = setTimeout(triggerDismiss, remainingRef.current)
    return () => clearTimeout(timerRef.current)
  }, [isPersistent, isPaused, isDismissing, triggerDismiss])

  const handleMouseEnter = () => {
    if (isPersistent || isDismissing) return
    clearTimeout(timerRef.current)
    remainingRef.current = Math.max(200, remainingRef.current - (Date.now() - startTimeRef.current))
    setIsPaused(true)
  }

  const handleMouseLeave = () => {
    if (isPersistent || isDismissing) return
    setIsPaused(false)
  }

  const typeClass = TYPE_STYLES[toast.type] || styles.typeSuccess

  return (
    <div
      className={`${styles.toastItem} ${typeClass} ${isDismissing ? styles.toastDismissing : ''}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={triggerDismiss}
      role="alert"
      aria-live="polite"
    >
      <div className={styles.iconWrapper}>
        {toast.icon || <ToastIcon type={toast.type} />}
      </div>

      <div className={styles.content}>
        {toast.title && <span className={styles.title}>{toast.title}</span>}
        <div className={styles.message}>{toast.message}</div>
      </div>

      <button
        type="button"
        className={styles.closeBtn}
        onClick={(e) => {
          e.stopPropagation()
          triggerDismiss()
        }}
        aria-label="Close notification"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>

      {!isPersistent && (
        <div
          className={`${styles.progressBar} ${styles.progressBarActive} ${isPaused ? styles.progressBarPaused : ''}`}
          style={{ animationDuration: `${duration}ms` }}
        />
      )}
    </div>
  )
}
