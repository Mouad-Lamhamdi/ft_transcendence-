import { API_BASE_URL, TOKEN_STORAGE_KEY } from './api'
import { readServerSentEvents } from './sseService'

export async function streamAssistantReply(
  message: string,
  options: {
    signal: AbortSignal
    onToken: (token: string) => void
  },
): Promise<void> {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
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

  await readServerSentEvents(response, ({ event, data }) => {
    let payload: unknown = data
    try {
      payload = JSON.parse(data)
    } catch {
      // Token event payloads may be plain text.
    }

    const record =
      payload && typeof payload === 'object'
        ? (payload as Record<string, unknown>)
        : {}
    const eventType = String(record.type ?? record.event ?? event).toLowerCase()
    if (eventType === 'error') {
      const message =
        (typeof payload === 'string' && payload) || (record.message ?? record.detail ?? record.error ?? 'The assistant request failed.')
      throw new Error(typeof message === 'string' ? message : 'The assistant request failed.')
    }
    if (eventType === 'token') {
      const content =
        typeof payload === 'string'
          ? payload
          : record.token ?? record.content ?? record.text ?? record.delta ?? record.data
      if (typeof content === 'string') options.onToken(content)
    }
  })
}
