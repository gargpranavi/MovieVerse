/*
   MovieVerse – chatbotApi.js
   Simple, readable Chatbot API client powered by Google Gemini,
   with a built-in offline fallback when no API key is configured.
*/

import { getGeminiApiKey } from './geminiAi.js'
import { shows } from '../../data/index.js'

const GEMINI_CHAT_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'

const SYSTEM_PROMPT =
  'You are MovieVerse Assistant, a friendly movie, TV series, and anime guide. ' +
  'Keep replies concise, helpful, and focused on films, shows, genres, and watchlists. ' +
  'Reply in plain text only — do not use Markdown formatting like *italics* or **bold**.'

/** Returns true if a Gemini API key is available for live chatbot replies. */
export function hasChatbotApiKey() {
  return Boolean(getGeminiApiKey())
}

/** Simple local fallback reply when offline or when no API key is set. */
function getOfflineReply(userMessage) {
  const q = userMessage.toLowerCase()

  const match = shows.find((s) =>
    q.includes(s.title.toLowerCase()) ||
    s.genres?.some((g) => q.includes(g.toLowerCase()))
  )

  if (match) {
    return `You might enjoy "${match.title}" (${match.genres?.join(', ') || 'Drama'}). ` +
      `${match.summary ? match.summary.replace(/<[^>]+>/g, '').slice(0, 140) + '...' : ''}`
  }

  return (
    'I am currently in offline mode (add a Gemini API key in AI Features or .env for live AI chat). ' +
    'Try asking about a genre like Sci-Fi, Drama, or Comedy, or a title in your MovieVerse catalog!'
  )
}

/**
 * Sends a chat message and recent conversation history to the Chatbot API.
 *
 * @param {Array<{ role: 'user' | 'assistant', text: string }>} history
 * @param {string} userMessage
 * @returns {Promise<{ reply: string, isOffline: boolean }>}
 */
export async function sendChatMessage(history = [], userMessage = '') {
  const trimmed = userMessage.trim()
  if (!trimmed) {
    throw new Error('Please enter a message.')
  }

  const apiKey = getGeminiApiKey()
  if (!apiKey) {
    return { reply: getOfflineReply(trimmed), isOffline: true }
  }

  const contents = [
    ...history.slice(-10).map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.text }],
    })),
    { role: 'user', parts: [{ text: trimmed }] },
  ]

  const res = await fetch(`${GEMINI_CHAT_URL}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents,
      generationConfig: { temperature: 0.7, maxOutputTokens: 400 },
    }),
  })

  if (!res.ok) {
    let message = `Chatbot API error (${res.status}). Please try again.`
    try {
      const errData = await res.json()
      if (errData?.error?.message) message = errData.error.message
    } catch {
      // keep status message
    }
    throw new Error(message)
  }

  const data = await res.json()
  const rawReply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
  const reply = rawReply?.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1')

  if (!reply) {
    throw new Error('Empty response from Chatbot API. Please try again.')
  }

  return { reply, isOffline: false }
}
