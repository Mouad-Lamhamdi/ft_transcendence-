import type { Booking } from '../types'
import { api } from './api'

interface CreateBookingPayload {
  carId: string
  pickupDate: string
  returnDate: string
  includeInsurance: boolean
}

export async function fetchMyBookings(signal?: AbortSignal): Promise<Booking[]> {
  const { data } = await api.get<Booking[]>('/bookings/me', { signal })
  return data
}

export async function createBooking(payload: CreateBookingPayload): Promise<Booking> {
  const { data } = await api.post<Booking>('/bookings', payload)
  return data
}

export async function cancelBooking(bookingId: string): Promise<Booking> {
  const { data } = await api.patch<Booking>(`/bookings/${bookingId}/cancel`)
  return data
}
