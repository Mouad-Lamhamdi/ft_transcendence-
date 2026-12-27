import { API_BASE_URL, TOKEN_STORAGE_KEY } from './api'

export interface AssistantTurn {
  role: 'user' | 'assistant'
  content: string
}

export async function streamAssistantReply(
  messages: AssistantTurn[],
  options: {
    signal: AbortSignal
    onToken: (token: string) => void
  },
): Promise<void> {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  const response = await fetch(`${API_BASE_URL}/assistant/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/plain',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ messages }),
    signal: options.signal,
  })

  if (!response.ok) {
    const details = await response.text()
    throw new Error(details || `Assistant request failed (${response.status}).`)
  }

  if (!response.body) {
    throw new Error('The assistant response did not include a readable stream.')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()

  while (true) {
    const { value, done } = await reader.read()
    if (done) break

    const token = decoder.decode(value, { stream: true })
    if (token) options.onToken(token)
  }

  const remaining = decoder.decode()
  if (remaining) options.onToken(remaining)
}
