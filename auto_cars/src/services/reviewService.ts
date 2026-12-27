import type { CarReview, CarReviewSummary } from '../types'
import { api } from './api'

interface CreateReviewPayload {
  rating: number
  comment: string
}

function unwrapList<T>(data: unknown, key: string): T[] {
  if (Array.isArray(data)) return data as T[]
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>
    const items = record[key] ?? record.data
    if (Array.isArray(items)) return items as T[]
  }
  throw new Error('The reviews response was not a list.')
}

function normalizeReview(value: unknown, index: number): CarReview {
  const review = value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {}
  const reviewer = review.user && typeof review.user === 'object'
    ? (review.user as Record<string, unknown>)
    : {}
  const reviewerName =
    review.reviewerName ??
    review.reviewer_name ??
    review.userName ??
    review.full_name ??
    reviewer.fullName ??
    reviewer.full_name ??
    reviewer.name
  const createdAt = review.createdAt ?? review.created_at
  return {
    id: String(review.id ?? index),
    rating: Number(review.rating ?? 0),
    comment: String(review.comment ?? ''),
    reviewerName: typeof reviewerName === 'string' ? reviewerName : '',
    createdAt: typeof createdAt === 'string' ? createdAt : '',
  }
}

export async function fetchCarReviews(
  carId: string,
  signal?: AbortSignal,
): Promise<CarReview[]> {
  const { data } = await api.get<unknown>(`/cars/${carId}/reviews`, { signal })
  return unwrapList<unknown>(data, 'reviews').map(normalizeReview)
}

export async function fetchCarReviewSummary(
  carId: string,
  signal?: AbortSignal,
): Promise<CarReviewSummary> {
  const { data } = await api.get<unknown>(
    `/cars/${carId}/reviews/summary`,
    { signal },
  )
  const response = data && typeof data === 'object'
    ? (data as Record<string, unknown>)
    : {}
  const summary = response.summary && typeof response.summary === 'object'
    ? (response.summary as Record<string, unknown>)
    : response
  const averageRating =
    summary.averageRating ?? summary.average_rating ?? summary.average
  const reviewCount =
    summary.reviewCount ??
    summary.review_count ??
    summary.totalReviews ??
    summary.count
  if (typeof averageRating !== 'number' || typeof reviewCount !== 'number') {
    throw new Error('The review summary response was invalid.')
  }
  return { averageRating, reviewCount }
}

export async function createCarReview(
  carId: string,
  payload: CreateReviewPayload,
): Promise<CarReview> {
  const { data } = await api.post<CarReview>(`/cars/${carId}/reviews`, payload)
  return data
}
