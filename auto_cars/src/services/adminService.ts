import type { Booking, UserRole } from '../types'
import type { Agency } from '../types'
import { api } from './api'

export interface AdminOverview 
{
  users: number
  customers: number
  agency_owners: number
  admins: number
  bookings: number
  active_bookings: number
  agencies: number
  vehicles: number
  available_vehicles: number
  reviews: number
  hidden_reviews: number
}

export interface AdminUser 
{
  id: string
  username: string
  fullName: string
  email: string
  role: UserRole
}

export interface AdminUserCreateInput {
  username: string
  fullName: string
  email: string
  password: string
  role: 'customer' | 'agency_owner'
}

export interface AdminUserProfileInput {
  username: string
  fullName: string
  email: string
}

export interface AdminActivityEvent 
{
  id: number
  eventType: string
  actorId: number | null
  targetType: string | null
  targetId: string | null
  summary: string
  metadata: Record<string, unknown>
  createdAt: string
}

export interface AdminFleetVehicle 
{
  id: number
  agencyId: number
  ownerId: string
  slug: string | null
  title: string
  imageUrl: string | null
  pickupLocation: string | null
  category: string
  city: string
  pricePerDay: number
  isAvailable: boolean
  features: string[]
}

export interface AdminReview 
{
  id: number
  vehicleId: number
  vehicleTitle: string
  author: string
  rating: number
  comment: string
  sentiment: string | null
  status: 'published' | 'hidden'
  moderationReason: string | null
  createdAt: string
}

interface ApiUser 
{
  id: number | string
  username: string
  full_name: string | null
  email: string
  role: string
}

function toAdminUser(user: ApiUser): AdminUser {
  return {
    id: String(user.id),
    username: user.username,
    fullName: user.full_name ?? '',
    email: user.email,
    role:
      user.role === 'admin' || user.role === 'agency_owner'
        ? user.role
        : user.role === 'agency'
          ? 'agency_owner'
          : 'customer',
  }
}

export async function fetchAdminOverview(signal?: AbortSignal): Promise<AdminOverview> {
  const { data } = await api.get<AdminOverview>('/admin/overview', { signal })
  return data
}

export async function fetchAdminUsers(signal?: AbortSignal): Promise<AdminUser[]> {
  const { data } = await api.get<ApiUser[]>('/users', { signal })
  return data.map(toAdminUser)
}

export async function createAdminUser(payload: AdminUserCreateInput): Promise<AdminUser> {
  const { data } = await api.post<ApiUser>('/users', {
    username: payload.username,
    full_name: payload.fullName,
    email: payload.email,
    password: payload.password,
    role: payload.role,
  })
  return toAdminUser(data)
}

export async function updateAdminUser(
  userId: string,
  payload: AdminUserProfileInput,
): Promise<AdminUser> {
  const { data } = await api.patch<ApiUser>(`/users/${userId}`, {
    username: payload.username,
    fullName: payload.fullName,
    email: payload.email,
  })
  return toAdminUser(data)
}

export async function deleteAdminUser(userId: string): Promise<void> {
  await api.delete(`/users/${userId}`)
}

export async function updateAdminUserRole(
  userId: string,
  role: UserRole,
): Promise<AdminUser> {
  const { data } = await api.patch<ApiUser>(`/users/${userId}/role`, { role })
  return toAdminUser(data)
}

export async function fetchAdminActivity(signal?: AbortSignal): Promise<AdminActivityEvent[]> {
  const { data } = await api.get<AdminActivityEvent[]>('/admin/activity', {
    params: { limit: 100 },
    signal,
  })
  return data
}

export async function fetchAdminBookings(signal?: AbortSignal): Promise<Booking[]> {
  const { data } = await api.get<Booking[]>('/admin/bookings', { signal })
  return data
}

export async function cancelAdminBooking(bookingId: string): Promise<Booking> {
  const { data } = await api.patch<Booking>(`/bookings/${bookingId}/cancel`)
  return data
}

export async function fetchAdminAgencies(signal?: AbortSignal): Promise<Agency[]> {
  const { data } = await api.get<Agency[]>('/agencies', { signal })
  return data
}

export async function fetchAdminVehicles(
  agencyId: number,
  signal?: AbortSignal,
): Promise<AdminFleetVehicle[]> {
  const { data } = await api.get<AdminFleetVehicle[]>(`/agencies/${agencyId}/vehicles`, {
    signal,
  })
  return data
}

export async function updateAdminVehicle(
  agencyId: number,
  vehicleId: number,
  payload: Pick<AdminFleetVehicle, 'title' | 'category' | 'city' | 'pricePerDay' | 'isAvailable'>,
): Promise<AdminFleetVehicle> {
  const { data } = await api.patch<AdminFleetVehicle>(
    `/agencies/${agencyId}/vehicles/${vehicleId}`,
    payload,
  )
  return data
}

export async function fetchAdminReviews(signal?: AbortSignal): Promise<AdminReview[]> {
  const { data } = await api.get<AdminReview[]>('/admin/reviews', { signal })
  return data
}

export async function moderateAdminReview(
  reviewId: number,
  status: AdminReview['status'],
): Promise<AdminReview> {
  const { data } = await api.patch<AdminReview>(`/admin/reviews/${reviewId}`, { status })
  return data
}
