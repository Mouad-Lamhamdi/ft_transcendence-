import type { RagCitation, StreamCallbacks } from '../types'
import { API_BASE_URL, ApiError, TOKEN_STORAGE_KEY } from './api'
import { readServerSentEvents } from './sseService'

function parseEventData(data: string): unknown {
  try {
    return JSON.parse(data)
  } catch {
    return data
  }
}

function getRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function getEventType(event: string, payload: unknown): string {
  const record = getRecord(payload)
  const type = record.type ?? record.event
  return String(type ?? event).toLowerCase()
}

function getToken(payload: unknown): string {
  if (typeof payload === 'string') return payload
  const record = getRecord(payload)
  const token = record.token ?? record.content ?? record.text ?? record.delta ?? record.data
  return typeof token === 'string' ? token : ''
}

function getCitations(payload: unknown): RagCitation[] {
  const record = getRecord(payload)
  const entries = Array.isArray(payload)
    ? payload
    : Array.isArray(record.sources ?? record.data)
      ? (record.sources ?? record.data) as unknown[]
      : []

  return entries.map((entry, index) => {
    const source = getRecord(entry)
    const isCar = source.source !== 'knowledge'
    const carId = isCar ? (source.carId ?? source.car_id ?? source.id) : null
    const title = source.title ?? source.name ?? source.car_name
    const snippet =
      source.snippet ?? source.content ?? source.text ?? source.description
    const score = source.score ?? source.relevance
    return {
      carId: carId == null ? undefined : String(carId),
      title: typeof title === 'string' ? title : `Source ${index + 1}`,
      snippet: typeof snippet === 'string' ? snippet : '',
      score: typeof score === 'number' ? score : 0,
    }
  })
}

function getErrorMessage(payload: unknown): string {
  const record = getRecord(payload)
  const message = record.message ?? record.detail ?? record.error
  if (typeof message === 'string') return message
  return typeof payload === 'string' ? payload : 'The AI request failed.'
}

export async function streamChatReply(
  message: string,
  options: {
    signal: AbortSignal
    callbacks: StreamCallbacks
  },
): Promise<void> {
  const { signal, callbacks } = options
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)

  try {
    const response = await fetch(`${API_BASE_URL}/ai/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ message }),
      signal,
    })
    let errored = false
    await readServerSentEvents(response, ({ event, data }) => {
      const payload = parseEventData(data)
      const eventType = getEventType(event, payload)
      if (eventType === 'sources') {
        callbacks.onCitations?.(getCitations(payload))
      } else if (eventType === 'token') {
        const value = getToken(payload)
        if (value) callbacks.onToken(value)
      } else if (eventType === 'error') {
        errored = true
        const record = getRecord(payload)
        const status = Number(record.status ?? record.status_code ?? record.code) || 0
        callbacks.onError?.(status, getErrorMessage(payload))
      }
    })
    if (!signal.aborted && !errored) callbacks.onComplete?.()
  } catch (error) {
    if (signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
      return
    }
    callbacks.onError?.(
      error instanceof ApiError ? error.status : 0,
      error instanceof Error ? error.message : 'The AI request failed.',
    )
  }
}
