import axios from 'axios'
import type { Car, CarFilters } from '../types'
import { api } from './api'

export function filterAndSortCars(cars: Car[], filters: CarFilters): Car[] {
  const query = filters.search.trim().toLowerCase()

  const filtered = cars.filter((car) => {
    const matchesSearch =
      !query ||
      car.name.toLowerCase().includes(query) ||
      car.make.toLowerCase().includes(query) ||
      car.model.toLowerCase().includes(query) ||
      car.category.toLowerCase().includes(query)

    const matchesFuel = filters.fuel === 'All' || car.fuel === filters.fuel
    const matchesTransmission =
      filters.transmission === 'All' || car.transmission === filters.transmission

    return matchesSearch && matchesFuel && matchesTransmission
  })

  switch (filters.sort) {
    case 'price-asc':
      return [...filtered].sort((a, b) => a.pricePerDay - b.pricePerDay)
    case 'price-desc':
      return [...filtered].sort((a, b) => b.pricePerDay - a.pricePerDay)
    case 'rating':
      return [...filtered].sort((a, b) => b.rating - a.rating)
    case 'featured':
    default:
      return [...filtered].sort(
        (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)),
      )
  }
}

export async function fetchCars(signal?: AbortSignal): Promise<Car[]> {
  const { data } = await api.get<Car[]>('/cars', { signal })
  return data
}

export async function fetchCarById(
  id: string,
  signal?: AbortSignal,
): Promise<Car | null> {
  try {
    const { data } = await api.get<Car>(`/cars/${id}`, { signal })
    return data
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null
    throw error
  }
}
