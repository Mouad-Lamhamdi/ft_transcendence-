import type { CarRecommendation } from '../types'
import { api } from './api'

export async function fetchRecommendations(
  signal?: AbortSignal,
): Promise<CarRecommendation[]> {
  const { data } = await api.get<CarRecommendation[]>('/recommendations', {
    signal,
  })
  if (!Array.isArray(data)) {
    throw new Error('The recommendations response was not a list.')
  }
  return data
}
