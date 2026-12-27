import type { FuelType, TransmissionType } from './car'

export interface Agency {
  id: number
  name: string
  city: string
}

export interface FleetCar {
  id: number
  carId: string
  title: string
  category: string
  city: string
  pickupLocation: string | null
  imageUrl: string | null
  pricePerDay: number
  isAvailable: boolean
}

export interface NewFleetCar {
  title: string
  make: string
  model: string
  category: string
  year: number
  pricePerDay: number
  fuel: FuelType
  transmission: TransmissionType
  seats: number
  horsepower: number
  rangeOrConsumption: string | null
  city: string
  imageUrl: string | null
  description: string
  features: string[]
}
