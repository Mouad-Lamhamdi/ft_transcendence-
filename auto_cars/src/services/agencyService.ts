import type { Agency, Booking, FleetCar, NewFleetCar } from '../types'
import { api } from './api'

export async function fetchMyAgency(signal?: AbortSignal): Promise<Agency | null> {
  const { data } = await api.get<Agency[]>('/agencies', { signal })
  return data[0] ?? null
}

export async function createAgency(payload: { name: string; city: string }): Promise<Agency> {
  const { data } = await api.post<Agency>('/agencies', payload)
  return data
}

export async function fetchAgencyCars(agencyId: number, signal?: AbortSignal): Promise<FleetCar[]> {
  const { data } = await api.get<FleetCar[]>(`/agencies/${agencyId}/vehicles`, { signal })
  return data
}

export async function createAgencyCar(agencyId: number, car: NewFleetCar): Promise<FleetCar> {
  const { data } = await api.post<FleetCar>(`/agencies/${agencyId}/vehicles`, car)
  return data
}

export async function setCarAvailability(
  agencyId: number,
  vehicleId: number,
  isAvailable: boolean,
): Promise<FleetCar> {
  const { data } = await api.patch<FleetCar>(
    `/agencies/${agencyId}/vehicles/${vehicleId}`,
    { isAvailable },
  )
  return data
}

export async function deleteAgencyCar(agencyId: number, vehicleId: number): Promise<void> {
  await api.delete(`/agencies/${agencyId}/vehicles/${vehicleId}`)
}

export async function fetchAgencyBookings(
  agencyId: number,
  signal?: AbortSignal,
): Promise<Booking[]> {
  const { data } = await api.get<Booking[]>(`/agencies/${agencyId}/bookings`, { signal })
  return data
}
