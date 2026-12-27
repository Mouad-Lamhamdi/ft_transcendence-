import { ApiError, expireSession, readErrorDetail, SESSION_EXPIRED_MESSAGE } from './api'

export interface ServerSentEvent {
  event: string
  data: string
}

export async function readServerSentEvents(
  response: Response,
  onEvent: (event: ServerSentEvent) => void,
): Promise<void> {
  if (!response.ok) {
    if (response.status === 401) {
      expireSession()
      throw new ApiError(401, SESSION_EXPIRED_MESSAGE)
    }
    const detail = readErrorDetail(await response.json().catch(() => null))
    throw new ApiError(response.status, detail ?? `Request failed (${response.status}).`)
  }
  if (!response.body) {
    throw new Error('The response did not include a readable stream.')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const dispatch = (block: string) => {
    let event = 'message'
    const data: string[] = []
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith('event:')) {
        event = line.slice(6).trim()
      } else if (line.startsWith('data:')) {
        data.push(line.slice(5).trimStart())
      }
    }
    if (data.length) onEvent({ event, data: data.join('\n') })
  }

  while (true) {
    const { value, done } = await reader.read()
    buffer += decoder.decode(value, { stream: !done })
    const blocks = buffer.split(/\r?\n\r?\n/)
    buffer = blocks.pop() ?? ''
    blocks.forEach(dispatch)
    if (done) break
  }

  if (buffer.trim()) dispatch(buffer)
}
