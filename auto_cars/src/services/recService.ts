import type { CarRecommendation } from '../types'
import { api, delay, USE_LIVE_API } from './api'
import { FLEET_CARS } from './carService'

const RECOMMENDATION_PROFILES: Array<{
  carId: string
  matchScore: number
  reasonTag: string
  reason: string
  highlights: string[]
}> = [
  {
    carId: 'tesla-model-3-lr',
    matchScore: 98,
    reasonTag: 'Best Electric Value',
    reason:
      'Matches your preference for low running costs and long-distance electric autonomy at under $100/day.',
    highlights: ['629 km WLTP range', 'Lowest cost per km in EV class', 'Available now'],
  },
  {
    carId: 'porsche-taycan-4s',
    matchScore: 95,
    reasonTag: 'Flagship Experience',
    reason:
      'Top-rated vehicle in the fleet (4.9★) with 800V ultra-fast charging for luxury weekend escapes.',
    highlights: ['536 hp dual-motor AWD', '4.9★ driver rating', 'Instant pickup'],
  },
  {
    carId: 'mercedes-c-class-amg',
    matchScore: 92,
    reasonTag: 'Executive Commute',
    reason:
      'Strong balance of hybrid efficiency (5.8 L/100 km) and business-ready cabin refinement.',
    highlights: ['AMG Line package', 'Mild-hybrid economy', '360° parking suite'],
  },
  {
    carId: 'volkswagen-golf-gti',
    matchScore: 87,
    reasonTag: 'Enthusiast Pick',
    reason:
      'The only manual performance hatchback in stock—ideal when you want direct driver engagement at $78/day.',
    highlights: ['6-speed manual', '245 hp turbo engine', 'Budget friendly'],
  },
  {
    carId: 'audi-a3-sportback',
    matchScore: 84,
    reasonTag: 'City Efficiency',
    reason:
      'Lowest daily rate in the showroom ($68/day) paired with diesel range for effortless intercity errands.',
    highlights: ['4.4 L/100 km efficiency', 'Easy city parking', 'S tronic automatic'],
  },
  {
    carId: 'bmw-x5-xdrive40i',
    matchScore: 81,
    reasonTag: 'Spacious Tourer',
    reason:
      'Recommended to watchlist for family or mountain trips—currently rented out, but alerts are ready.',
    highlights: ['375 hp xDrive AWD', '4.9★ luxury SUV', 'Watchlist ready'],
  },
]

export async function fetchRecommendations(
  seed = 0,
  signal?: AbortSignal,
): Promise<CarRecommendation[]> {
  if (USE_LIVE_API) {
    try {
      const { data } = await api.get<CarRecommendation[]>('/recommendations', {
        params: { seed },
        signal,
      })
      if (Array.isArray(data) && data.length > 0) {
        return data
      }
    } catch {
      // Fallback to local recommendation engine
    }
  }

  await delay(650, signal)

  const mapped = RECOMMENDATION_PROFILES.map((profile, idx) => {
    const car = FLEET_CARS.find((item) => item.id === profile.carId)
    if (!car) return null
    const jitter = seed === 0 ? 0 : ((idx + seed) % 3) - 1
    const adjustedScore = Math.max(78, Math.min(99, profile.matchScore + jitter))
    return {
      id: `rec-${profile.carId}`,
      car,
      matchScore: adjustedScore,
      reasonTag: profile.reasonTag,
      reason: profile.reason,
      highlights: profile.highlights,
    } satisfies CarRecommendation
  }).filter((item): item is CarRecommendation => item !== null)

  if (seed % 2 === 1) {
    return [...mapped].sort((a, b) => a.car.pricePerDay - b.car.pricePerDay)
  }
  return [...mapped].sort((a, b) => b.matchScore - a.matchScore)
}
