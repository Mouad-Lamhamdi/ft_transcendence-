import type { CarReview, CarReviewSummary } from '../types'
import { api } from './api'

// The AI reads each review before it is published, which can be slow the first time.
const REVIEW_TIMEOUT_MS = 60_000

export async function fetchCarReviews(
  carId: string,
  signal?: AbortSignal,
): Promise<CarReview[]> {
  const { data } = await api.get<CarReview[]>(`/cars/${carId}/reviews`, { signal })
  return data
}

export async function fetchCarReviewSummary(
  carId: string,
  signal?: AbortSignal,
): Promise<CarReviewSummary> {
  const { data } = await api.get<CarReviewSummary>(`/cars/${carId}/reviews/summary`, { signal })
  return data
}

export async function createCarReview(
  carId: string,
  payload: { rating: number; comment: string },
): Promise<CarReview> {
  const { data } = await api.post<CarReview>(`/cars/${carId}/reviews`, payload, {
    timeout: REVIEW_TIMEOUT_MS,
  })
  return data
}
