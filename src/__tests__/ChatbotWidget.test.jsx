import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ChatbotWidget from '../components/common/Chatbot/ChatbotWidget.jsx'
import * as chatbotApi from '../services/api/chatbotApi.js'

jest.mock('../services/api/chatbotApi.js', () => ({
  sendChatMessage: jest.fn(),
  hasChatbotApiKey: jest.fn(),
}))

describe('ChatbotWidget', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    window.HTMLElement.prototype.scrollIntoView = jest.fn()
    chatbotApi.hasChatbotApiKey.mockReturnValue(true)
  })

  test('opens and closes the chat panel', async () => {
    const user = userEvent.setup()
    render(<ChatbotWidget />)

    expect(screen.queryByRole('region', { name: /movieverse ai chatbot/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /open movieverse ai chat/i }))
    expect(screen.getByRole('region', { name: /movieverse ai chatbot/i })).toBeInTheDocument()
    expect(screen.getByText('Live')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close chatbot' }))
    expect(screen.queryByRole('region', { name: /movieverse ai chatbot/i })).not.toBeInTheDocument()
  })

  test('shows Thinking... loading state and displays bot reply', async () => {
    const user = userEvent.setup()
    let resolveReply
    chatbotApi.sendChatMessage.mockReturnValue(
      new Promise((resolve) => {
        resolveReply = resolve
      })
    )

    render(<ChatbotWidget />)
    await user.click(screen.getByRole('button', { name: /open movieverse ai chat/i }))

    await user.type(screen.getByPlaceholderText(/ask for a movie vibe/i), 'Recommend a sci-fi movie')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(screen.getByText('Thinking...')).toBeInTheDocument()

    resolveReply({ reply: 'Try Interstellar or Blade Runner 2049!', isOffline: false })

    expect(await screen.findByText('Try Interstellar or Blade Runner 2049!')).toBeInTheDocument()
    expect(screen.queryByText('Thinking...')).not.toBeInTheDocument()
  })

  test('shows error state and retries when Retry is clicked', async () => {
    const user = userEvent.setup()
    chatbotApi.sendChatMessage
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ reply: 'Retry worked! Watch Inception.', isOffline: false })

    render(<ChatbotWidget />)
    await user.click(screen.getByRole('button', { name: /open movieverse ai chat/i }))

    await user.type(screen.getByPlaceholderText(/ask for a movie vibe/i), 'Give me a thriller')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Network error')
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Retry worked! Watch Inception.')).toBeInTheDocument()
  })

  test('quick mood chip sends prompt and Clear resets conversation', async () => {
    const user = userEvent.setup()
    chatbotApi.sendChatMessage.mockResolvedValue({
      reply: 'Try The Grand Budapest Hotel!',
      isOffline: false,
    })

    render(<ChatbotWidget />)
    await user.click(screen.getByRole('button', { name: /open movieverse ai chat/i }))

    await user.click(screen.getByRole('button', { name: /surprise me/i }))
    expect(await screen.findByText('Try The Grand Budapest Hotel!')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear' }))
    await waitFor(() => {
      expect(screen.queryByText('Try The Grand Budapest Hotel!')).not.toBeInTheDocument()
    })
  })
})
