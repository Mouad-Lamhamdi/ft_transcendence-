export type Sentiment = 'positive' | 'neutral' | 'negative'

export interface CarReview {
  id: number
  author: string
  rating: number
  comment: string
  sentiment: Sentiment | null
  status: 'published' | 'hidden'
  created_at: string
  moderation_reason: string | null
}

export interface CarReviewSummary {
  total: number
  positive: number
  neutral: number
  negative: number
  positive_percent: number
}
