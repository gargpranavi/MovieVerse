import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../../../context/index.js'
import { useToast } from '../../common/Toast/index.js'
import {
  fetchMovieReviews,
  createMovieReview,
  updateMovieReview,
  deleteMovieReview,
} from '../../../services/api/api.js'
import styles from './MovieReviewsSection.module.css'

export default function MovieReviewsSection({ movieId, refreshKey = 0 }) {
  const { user } = useAuth()
  const { toast } = useToast()

  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // New review form state
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Inline edit state
  const [editingId, setEditingId] = useState(null)
  const [editRating, setEditRating] = useState(5)
  const [editComment, setEditComment] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  const currentUserId = String(user?.id || 'u1')
  const currentUserName = user?.displayName || user?.name || 'MovieVerse User'

  const loadReviews = useCallback(async () => {
    if (!movieId) return
    setLoading(true)
    setError('')
    try {
      const data = await fetchMovieReviews(movieId)
      setReviews(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Could not load reviews.')
    } finally {
      setLoading(false)
    }
  }, [movieId])

  useEffect(() => {
    loadReviews()
  }, [loadReviews, refreshKey])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!comment.trim()) {
      toast.error('Please write a short review first.')
      return
    }

    setSubmitting(true)
    try {
      const created = await createMovieReview({
        movieId,
        userId: currentUserId,
        userName: currentUserName,
        rating,
        comment,
      })
      setReviews((prev) => [created, ...prev])
      setComment('')
      setRating(5)
      toast.success('Review posted!')
    } catch (err) {
      toast.error(err.message || 'Failed to post review.')
    } finally {
      setSubmitting(false)
    }
  }

  function startEdit(review) {
    setEditingId(review.id)
    setEditRating(review.rating)
    setEditComment(review.comment)
  }

  async function handleSaveEdit(reviewId) {
    if (!editComment.trim()) {
      toast.error('Review comment cannot be empty.')
      return
    }
    setSavingEdit(true)
    try {
      const updated = await updateMovieReview(reviewId, {
        rating: editRating,
        comment: editComment,
      })
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? updated : r)))
      setEditingId(null)
      toast.success('Review updated!')
    } catch (err) {
      toast.error(err.message || 'Failed to update review.')
    } finally {
      setSavingEdit(false)
    }
  }

  async function handleDelete(reviewId) {
    try {
      await deleteMovieReview(reviewId)
      setReviews((prev) => prev.filter((r) => r.id !== reviewId))
      toast.info('Review deleted.')
    } catch (err) {
      toast.error(err.message || 'Failed to delete review.')
    }
  }

  return (
    <section className={styles.section} aria-label="Reviews and Ratings">
      <div className={styles.header}>
        <h3 className={styles.heading}>Reviews &amp; Ratings</h3>
        <span className={styles.count}>
          {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
        </span>
      </div>

      {/* Add review form */}
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.starRow}>
          <span className={styles.starLabel}>Your Rating:</span>
          <div className={styles.stars} role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className={`${styles.starBtn} ${star <= rating ? styles.starActive : ''}`}
                onClick={() => setRating(star)}
                aria-label={`${star} star${star > 1 ? 's' : ''}`}
              >
                ★
              </button>
            ))}
          </div>
        </div>

        <textarea
          className={styles.textarea}
          rows={2}
          placeholder="Share what you thought about this title..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          disabled={submitting}
        />

        <div className={styles.formActions}>
          <button type="submit" className={styles.submitBtn} disabled={submitting}>
            {submitting ? 'Posting...' : 'Post Review'}
          </button>
        </div>
      </form>

      {/* Reviews list */}
      {loading && <p className={styles.statusText}>Loading reviews...</p>}

      {!loading && error && (
        <div className={styles.errorBox}>
          <span>{error}</span>
          <button type="button" className={styles.retryBtn} onClick={loadReviews}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && reviews.length === 0 && (
        <p className={styles.statusText}>No reviews yet. Be the first to review!</p>
      )}

      {!loading && !error && reviews.length > 0 && (
        <ul className={styles.list}>
          {reviews.map((rev) => {
            const isOwner = String(rev.userId) === currentUserId
            const isEditing = editingId === rev.id

            return (
              <li key={rev.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <div>
                    <span className={styles.author}>{rev.userName || 'Anonymous'}</span>
                    <span className={styles.date}>{rev.createdAt}</span>
                  </div>
                  <span className={styles.badge} aria-label={`${rev.rating} out of 5 stars`}>
                    {'★'.repeat(rev.rating)}{'☆'.repeat(Math.max(0, 5 - rev.rating))}
                  </span>
                </div>

                {isEditing ? (
                  <div className={styles.editBox}>
                    <div className={styles.stars}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          className={`${styles.starBtn} ${star <= editRating ? styles.starActive : ''}`}
                          onClick={() => setEditRating(star)}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                    <textarea
                      className={styles.textarea}
                      rows={2}
                      value={editComment}
                      onChange={(e) => setEditComment(e.target.value)}
                      disabled={savingEdit}
                    />
                    <div className={styles.editActions}>
                      <button
                        type="button"
                        className={styles.submitBtn}
                        onClick={() => handleSaveEdit(rev.id)}
                        disabled={savingEdit}
                      >
                        {savingEdit ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        className={styles.cancelBtn}
                        onClick={() => setEditingId(null)}
                        disabled={savingEdit}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className={styles.comment}>{rev.comment}</p>
                    {isOwner && (
                      <div className={styles.ownerActions}>
                        <button type="button" className={styles.linkBtn} onClick={() => startEdit(rev)}>
                          Edit
                        </button>
                        <button type="button" className={styles.deleteBtn} onClick={() => handleDelete(rev.id)}>
                          Delete
                        </button>
                      </div>
                    )}
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
