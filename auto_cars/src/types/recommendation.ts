import type { Car } from './car'

export interface CarRecommendation {
  id: string
  car: Car
  matchScore: number | null
  reasonTag: string
  reason: string
  highlights: string[]
}
