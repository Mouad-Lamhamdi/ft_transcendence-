export type FuelType = 'Electric' | 'Hybrid' | 'Petrol' | 'Diesel'
export type TransmissionType = 'Automatic' | 'Manual'
export type CarStatus = 'Available' | 'Rented'

export interface Car {
  id: string
  make: string
  model: string
  name: string
  category: string
  year: number
  pricePerDay: number
  fuel: FuelType
  transmission: TransmissionType
  seats: number
  horsepower: number
  rangeOrConsumption: string
  location: string
  rating: number
  reviewCount: number
  status: CarStatus
  image: string
  description: string
  features: string[]
  featured?: boolean
  ownerId?: string
}

export interface CarFilters {
  search: string
  fuel: FuelType | 'All'
  transmission: TransmissionType | 'All'
  sort: 'featured' | 'price-asc' | 'price-desc' | 'rating'
}
