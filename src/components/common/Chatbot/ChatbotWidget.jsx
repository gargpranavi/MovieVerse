import { useState, useRef, useEffect } from 'react'
import { sendChatMessage, hasChatbotApiKey } from '../../../services/api/chatbotApi.js'
import styles from './ChatbotWidget.module.css'

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  text: 'Hi! I am MovieVerse Assistant. Ask me for movie recommendations, genres, or show ideas.',
}

const QUICK_PROMPTS = [
  '🎬 Surprise me',
  '🚀 Mind-bending Sci-Fi',
  '😂 Feel-good Comedy',
  '🕵️ Dark Thriller',
]

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([INITIAL_MESSAGE])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [failedMessage, setFailedMessage] = useState('')

  const endRef = useRef(null)
  const isLive = hasChatbotApiKey()

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, loading, error, isOpen])

  async function submitMessage(textToSend, addUserBubble = true) {
    const trimmed = textToSend.trim()
    if (!trimmed || loading) return

    const historySnapshot = messages

    if (addUserBubble) {
      setMessages((prev) => [
        ...prev,
        { id: `user-${Date.now()}`, role: 'user', text: trimmed },
      ])
      setInput('')
    }

    setLoading(true)
    setError('')
    setFailedMessage('')

    try {
      const { reply } = await sendChatMessage(historySnapshot, trimmed)
      setMessages((prev) => [
        ...prev,
        { id: `bot-${Date.now()}`, role: 'assistant', text: reply },
      ])
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
      setFailedMessage(trimmed)
    } finally {
      setLoading(false)
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault()
    submitMessage(input, true)
  }

  function handleRetry() {
    if (!failedMessage) return
    submitMessage(failedMessage, false)
  }

  function handleClear() {
    setMessages([INITIAL_MESSAGE])
    setError('')
    setFailedMessage('')
  }

  return (
    <div className={styles.wrapper}>
      {isOpen && (
        <section className={styles.panel} aria-label="MovieVerse AI Chatbot">
          <header className={styles.header}>
            <div className={styles.titleGroup}>
              <span className={styles.headerDot} aria-hidden="true" />
              <span className={styles.title}>MovieVerse AI</span>
              <span className={styles.statusBadge}>
                {isLive ? 'Live' : 'Offline Mode'}
              </span>
            </div>
            <div className={styles.headerActions}>
              <button
                type="button"
                className={styles.clearBtn}
                onClick={handleClear}
                title="Clear chat"
              >
                Clear
              </button>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setIsOpen(false)}
                aria-label="Close chatbot"
              >
                ✕
              </button>
            </div>
          </header>

          <div className={styles.messages}>
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={msg.role === 'user' ? styles.userMsg : styles.botMsg}
              >
                {msg.text}
              </div>
            ))}

            {loading && (
              <div className={styles.loadingMsg} aria-live="polite">
                <span className={styles.typingDots}>
                  <span /><span /><span />
                </span>
                Thinking...
              </div>
            )}

            {error && (
              <div className={styles.errorBox} role="alert">
                <span>{error}</span>
                <button type="button" className={styles.retryBtn} onClick={handleRetry}>
                  Retry
                </button>
              </div>
            )}

            <div ref={endRef} />
          </div>

          <div className={styles.quickRow}>
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className={styles.quickChip}
                onClick={() => submitMessage(prompt, true)}
                disabled={loading}
              >
                {prompt}
              </button>
            ))}
          </div>

          <form className={styles.inputBar} onSubmit={handleFormSubmit}>
            <input
              type="text"
              className={styles.input}
              placeholder="Ask for a movie vibe or title..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />
            <button
              type="submit"
              className={styles.sendBtn}
              disabled={loading || !input.trim()}
            >
              Send
            </button>
          </form>
        </section>
      )}

      <div className={styles.fabContainer}>
        {!isOpen && (
          <span className={styles.fabTooltip} aria-hidden="true">
            Ask MovieVerse AI ✨
          </span>
        )}

        <button
          type="button"
          className={`${styles.fab} ${isOpen ? styles.fabOpen : ''}`}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? 'Close MovieVerse AI chat' : 'Open MovieVerse AI chat'}
        >
          {isOpen ? (
            <span className={styles.fabClose}>✕</span>
          ) : (
            <span className={styles.orbWrap} aria-hidden="true">
              <span className={styles.orbAura} />
              <span className={styles.orbitRingOne} />
              <span className={styles.orbitRingTwo} />
              <span className={styles.orb}>
                <span className={styles.orbGlow} />
                <span className={styles.orbEyes}>
                  <span className={styles.eye} />
                  <span className={styles.eye} />
                </span>
              </span>
            </span>
          )}
        </button>
      </div>
    </div>
  )
}
