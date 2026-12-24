export type UserRole = 'customer' | 'agency_owner'

export interface User {
  id: string
  fullName: string
  email: string
  memberSince: string
  role: UserRole
  preferredFuel?: 'Electric' | 'Hybrid' | 'Petrol' | 'Diesel'
  tier: 'Standard' | 'Showroom Plus'
}

export interface AuthResponse {
  accessToken: string
  user: User
}

export interface LoginPayload {
  email: string
  password: string
  role: UserRole
}

export interface RegisterPayload {
  fullName: string
  email: string
  password: string
  role: UserRole
}

export type BookingStatus = 'Confirmed' | 'Upcoming' | 'Cancelled'

export interface Booking {
  id: string
  carId: string
  carName: string
  carCategory: string
  carImage: string
  pickupDate: string
  returnDate: string
  days: number
  pricePerDay: number
  totalPrice: number
  pickupLocation: string
  status: BookingStatus
  createdAt: string
}
