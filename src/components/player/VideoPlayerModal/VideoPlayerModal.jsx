/*
  VideoPlayerModal.jsx — improved with accessibility (Member 3)
  & wired to db.json local videoUrl + YouTube trailerUrl fallback.
*/
import { useEffect, useRef, useState } from 'react'
import { fetchCatalogMovies } from '../../../services/api/api.js'
import styles from './VideoPlayerModal.module.css'

const DEFAULT_LOCAL_VIDEO = '/videos/demo.mp4'

function CloseIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  )
}

function PlayBigIcon() {
  return (
    <svg width="56" height="56" viewBox="0 0 24 24" fill="currentColor">
      <path d="M8 5v14l11-7L8 5z" />
    </svg>
  )
}

function VolumeOnIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
    </svg>
  )
}

function VolumeMuteIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
      <line x1="23" y1="9" x2="17" y2="15"></line>
      <line x1="17" y1="9" x2="23" y2="15"></line>
    </svg>
  )
}

function FullscreenIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path>
    </svg>
  )
}

function withAutoplay(embedUrl) {
  if (!embedUrl) return ''
  return embedUrl.includes('?') ? `${embedUrl}&autoplay=1` : `${embedUrl}?autoplay=1`
}

async function fetchTmdbTrailer(movieId, mediaType = 'movie') {
  const apiKey = (import.meta.env.VITE_TMDB_API_KEY || '').trim()
  if (!apiKey || !movieId || !String(movieId).startsWith('tmdb-')) return ''

  const numericId = String(movieId).replace('tmdb-', '')
  const baseUrl = (
    import.meta.env.VITE_TMDB_BASE_URL &&
    import.meta.env.VITE_TMDB_BASE_URL !== 'https://api.themoviedb.org/3'
      ? import.meta.env.VITE_TMDB_BASE_URL
      : import.meta.env.DEV
        ? '/tmdb-proxy/3'
        : 'https://api.themoviedb.org/3'
  ).replace(/\/$/, '')
  const type = mediaType === 'tv' ? 'tv' : 'movie'

  try {
    const res = await fetch(`${baseUrl}/${type}/${numericId}/videos?language=en-US`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
    })
    if (!res.ok) return ''
    const data = await res.json()
    const list = Array.isArray(data?.results) ? data.results : []
    const trailer =
      list.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
      list.find((v) => v.site === 'YouTube')
    return trailer?.key ? `https://www.youtube.com/embed/${trailer.key}` : ''
  } catch {
    return ''
  }
}

export default function VideoPlayerModal({
  isOpen,
  onClose,
  movieTitle,
  movieId,
  videoUrl: propVideoUrl,
  trailerUrl: propTrailerUrl,
  mediaType,
}) {
  const videoRef = useRef(null)
  const wrapperRef = useRef(null)
  const modalRef = useRef(null)

  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [mode, setMode] = useState('local') // 'local' | 'trailer'
  const [resolvedLocalUrl, setResolvedLocalUrl] = useState(propVideoUrl || DEFAULT_LOCAL_VIDEO)
  const [resolvedTrailerUrl, setResolvedTrailerUrl] = useState(propTrailerUrl || '')
  const [videoError, setVideoError] = useState(false)

  // ── Lock body scroll when modal opens ─────────────────────────────────────
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  // ── Resolve videoUrl / trailerUrl from props, db.json /movies, or TMDB ────
  useEffect(() => {
    if (!isOpen) return
    let cancelled = false

    setMode('local')
    setVideoError(false)
    setResolvedLocalUrl(propVideoUrl || DEFAULT_LOCAL_VIDEO)
    setResolvedTrailerUrl(propTrailerUrl || '')

    async function resolveSources() {
      let localUrl = propVideoUrl || ''
      let trailerUrl = propTrailerUrl || ''

      if (!localUrl || !trailerUrl) {
        try {
          const catalog = await fetchCatalogMovies()
          if (Array.isArray(catalog)) {
            const match =
              (movieId && catalog.find((m) => String(m.id) === String(movieId))) ||
              (movieTitle &&
                catalog.find(
                  (m) => m.title?.toLowerCase() === String(movieTitle).toLowerCase()
                ))
            if (match) {
              if (!localUrl && match.videoUrl) localUrl = match.videoUrl
              if (!trailerUrl && match.trailerUrl) trailerUrl = match.trailerUrl
            }
          }
        } catch {
          // JSON Server offline or unavailable; use local fallback
        }
      }

      if (!trailerUrl && movieId && String(movieId).startsWith('tmdb-')) {
        trailerUrl = await fetchTmdbTrailer(movieId, mediaType)
      }

      if (!cancelled) {
        setResolvedLocalUrl(localUrl || DEFAULT_LOCAL_VIDEO)
        setResolvedTrailerUrl(trailerUrl || '')
      }
    }

    resolveSources()
    return () => {
      cancelled = true
    }
  }, [isOpen, movieId, movieTitle, propVideoUrl, propTrailerUrl, mediaType])

  // ── Auto-play when local video opens or resets on close ───────────────────
  useEffect(() => {
    if (!isOpen && videoRef.current) {
      videoRef.current.pause()
      videoRef.current.currentTime = 0
      setIsPlaying(false)
      setProgress(0)
      setDuration(0)
      return
    }

    if (isOpen && mode === 'local' && videoRef.current) {
      videoRef.current.play().catch(() => {
        // Browser blocked unmuted autoplay; user can click play overlay
      })
    }
  }, [isOpen, mode, resolvedLocalUrl])

  // ── Focus trap + Escape key + focus restoration (Member 3 addition) ───────
  useEffect(() => {
    if (!isOpen) return

    const previouslyFocused = document.activeElement
    const focusTimer = setTimeout(() => {
      modalRef.current?.focus()
    }, 50)

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }

      if (e.key !== 'Tab') return

      const modal = modalRef.current
      if (!modal) return

      const focusable = modal.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (e.shiftKey) {
        if (document.activeElement === first || document.activeElement === modal) {
          e.preventDefault()
          last.focus()
        }
      } else if (document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      clearTimeout(focusTimer)
      document.removeEventListener('keydown', handleKeyDown)
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus()
      }
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleWrapperClick = () => {
    if (mode !== 'local' || videoError) return
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      video.play().catch(() => {})
    } else {
      video.pause()
    }
  }

  const handleVolumeToggle = (e) => {
    e.stopPropagation()
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setIsMuted(video.muted)
  }

  const handleFullscreen = (e) => {
    e.stopPropagation()
    const wrapper = wrapperRef.current
    if (!wrapper) return
    if (document.fullscreenElement) {
      document.exitFullscreen()
    } else {
      wrapper.requestFullscreen().catch(() => {})
    }
  }

  const handleProgressClick = (e) => {
    e.stopPropagation()
    const video = videoRef.current
    if (!video || !duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - rect.left) / rect.width
    video.currentTime = ratio * duration
  }

  const handleVideoError = () => {
    if (resolvedLocalUrl !== DEFAULT_LOCAL_VIDEO) {
      setResolvedLocalUrl(DEFAULT_LOCAL_VIDEO)
      return
    }
    if (resolvedTrailerUrl) {
      setMode('trailer')
      return
    }
    setVideoError(true)
  }

  const formatTime = (secs) => {
    if (!secs || Number.isNaN(secs)) return '0:00'
    const m = Math.floor(secs / 60)
    const s = Math.floor(secs % 60)
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  return (
    <div className={styles.overlay} onClick={onClose} role="presentation">
      <div
        className={styles.modalContent}
        onClick={(e) => e.stopPropagation()}
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Video player: ${movieTitle}`}
        tabIndex="-1"
      >
        {/* Close Button */}
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close Video Player">
          <CloseIcon />
        </button>

        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerMeta}>
            <span className={styles.nowPlaying}>
              {mode === 'trailer' ? 'OFFICIAL TRAILER' : 'NOW PLAYING'}
            </span>
            <h2 className={styles.title}>{movieTitle}</h2>
          </div>

          {resolvedTrailerUrl && (
            <div className={styles.modeSwitch} role="group" aria-label="Playback source">
              <button
                type="button"
                className={`${styles.modeBtn} ${mode === 'local' ? styles.modeBtnActive : ''}`}
                onClick={() => {
                  setVideoError(false)
                  setMode('local')
                }}
              >
                Local Video
              </button>
              <button
                type="button"
                className={`${styles.modeBtn} ${mode === 'trailer' ? styles.modeBtnActive : ''}`}
                onClick={() => setMode('trailer')}
              >
                YouTube Trailer
              </button>
            </div>
          )}
        </div>

        {/* Video area */}
        <div ref={wrapperRef} className={styles.videoWrapper} onClick={handleWrapperClick}>
          {mode === 'trailer' && resolvedTrailerUrl ? (
            <iframe
              className={styles.video}
              src={withAutoplay(resolvedTrailerUrl)}
              title={`${movieTitle} Trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <>
              <video
                ref={videoRef}
                key={resolvedLocalUrl}
                className={styles.video}
                src={resolvedLocalUrl}
                playsInline
                autoPlay
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onError={handleVideoError}
                onTimeUpdate={() => {
                  const video = videoRef.current
                  if (video && video.duration) {
                    setProgress((video.currentTime / video.duration) * 100)
                  }
                }}
                onLoadedMetadata={() => {
                  if (videoRef.current) setDuration(videoRef.current.duration)
                }}
              />

              {videoError && (
                <div className={styles.playerFallback} onClick={(e) => e.stopPropagation()}>
                  <p>Unable to load video playback.</p>
                  {resolvedTrailerUrl && (
                    <button
                      type="button"
                      className={styles.fallbackBtn}
                      onClick={() => setMode('trailer')}
                    >
                      Watch YouTube Trailer
                    </button>
                  )}
                </div>
              )}

              {!isPlaying && !videoError && (
                <div className={styles.centerPlay}>
                  <PlayBigIcon />
                </div>
              )}

              {!videoError && (
                <div className={styles.controls} onClick={(e) => e.stopPropagation()}>
                  <div className={styles.progressBar} onClick={handleProgressClick}>
                    <div className={styles.progressFill} style={{ width: `${progress}%` }} />
                  </div>

                  <div className={styles.controlsRow}>
                    <span className={styles.timeLabel}>
                      {formatTime(videoRef.current?.currentTime)} / {formatTime(duration)}
                    </span>
                    <div className={styles.controlsRight}>
                      <button
                        className={styles.controlBtn}
                        onClick={handleVolumeToggle}
                        aria-label={isMuted ? 'Unmute' : 'Mute'}
                      >
                        {isMuted ? <VolumeMuteIcon /> : <VolumeOnIcon />}
                      </button>
                      <button
                        className={styles.controlBtn}
                        onClick={handleFullscreen}
                        aria-label="Fullscreen"
                      >
                        <FullscreenIcon />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
