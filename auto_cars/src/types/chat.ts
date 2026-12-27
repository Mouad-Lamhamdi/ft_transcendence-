export interface RagCitation {
  carId: string
  source?: 'vehicle' | 'knowledge'
  title: string
  snippet: string
  score: number
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  isStreaming?: boolean
  citations?: RagCitation[]
  error?: {
    code: number
    message: string
    retryPrompt?: string
  }
}

export interface ChatThread {
  id: string
  title: string
  updatedAt: string
  messages: ChatMessage[]
}

export interface StreamCallbacks {
  onToken: (token: string) => void
  onCitations?: (citations: RagCitation[]) => void
  onComplete?: () => void
  onError?: (status: number, message: string) => void
}
