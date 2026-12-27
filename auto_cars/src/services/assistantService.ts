import { API_BASE_URL, readSseStream, TOKEN_STORAGE_KEY } from './api'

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
  const message = messages
    .map(({ role, content }) => `${role === 'user' ? 'User' : 'Assistant'}: ${content}`)
    .join('\n')
    .slice(-2000)
  const response = await fetch(`${API_BASE_URL}/ai/playground`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ message }),
    signal: options.signal,
  })

  if (!response.ok) {
    const details = await response.text()
    throw new Error(details || `Assistant request failed (${response.status}).`)
  }

  let streamError: string | null = null
  await readSseStream(response, (event, rawData) => {
    if (event === 'token') {
      options.onToken(JSON.parse(rawData) as string)
    } else if (event === 'error') {
      streamError = JSON.parse(rawData) as string
    }
  })
  if (streamError) throw new Error(streamError)
}
