import type {
  AuthResponse,
  Booking,
  LoginPayload,
  RegisterPayload,
  User,
} from '../types'
import {
  api,
  BOOKINGS_STORAGE_KEY,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from './api'

function getRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return {}
}

function normalizeUser(value: unknown): User {
  const user = getRecord(value)
  const role = user.role === 'agency_owner' ? 'agency_owner' : 'customer'
  const fullName = user.fullName ?? user.full_name ?? user.name
  return {
    id: String(user.id ?? user.user_id ?? ''),
    fullName: typeof fullName === 'string' ? fullName : '',
    email: String(user.email ?? ''),
    memberSince: String(user.memberSince ?? user.member_since ?? ''),
    role,
    preferredFuel:
      user.preferredFuel === 'Electric' ||
      user.preferredFuel === 'Hybrid' ||
      user.preferredFuel === 'Petrol' ||
      user.preferredFuel === 'Diesel'
        ? user.preferredFuel
        : undefined,
    tier: user.tier === 'Showroom Plus' ? 'Showroom Plus' : 'Standard',
  }
}

function findToken(value: unknown): string | null {
  const response = getRecord(value)
  const nested = getRecord(response.data)
  const token =
    response.accessToken ??
    response.access_token ??
    response.token ??
    nested.accessToken ??
    nested.access_token ??
    nested.token
  return typeof token === 'string' && token ? token : null
}

function extractToken(value: unknown): string {
  const token = findToken(value)
  if (!token) {
    throw new Error('The authentication response did not include an access token.')
  }
  return token
}

export function getStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    if (!raw) return null
    return normalizeUser(JSON.parse(raw))
  } catch {
    return null
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export async function fetchCurrentUser(signal?: AbortSignal): Promise<User> {
  const { data } = await api.get<unknown>('/auth/me', { signal })
  const record = getRecord(data)
  const envelope = getRecord(record.data)
  const payload = Object.keys(envelope).length ? envelope : record
  const nested = getRecord(payload.user)
  return normalizeUser(Object.keys(nested).length ? nested : payload)
}

export function saveAuthSession(response: AuthResponse): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, response.accessToken)
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.user))
}

export function clearAuthSession(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  localStorage.removeItem(USER_STORAGE_KEY)
}

export async function loginRequest(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await api.post<unknown>('/auth/login', payload)
  const accessToken = extractToken(data)
  localStorage.setItem(TOKEN_STORAGE_KEY, accessToken)
  try {
    const user = await fetchCurrentUser()
    const response = { accessToken, user }
    saveAuthSession(response)
    return response
  } catch (error) {
    clearAuthSession()
    throw error
  }
}

export async function registerRequest(
  payload: RegisterPayload,
): Promise<AuthResponse> {
  const registerBody = {
    fullName: payload.fullName,
    email: payload.email,
    password: payload.password,
    role: payload.role,
  }
  const { data } = await api.post<unknown>('/auth/register', registerBody)
  try {
    const accessToken =
      findToken(data) ??
      extractToken(
        (
          await api.post<unknown>('/auth/login', {
            email: payload.email,
            password: payload.password,
          })
        ).data,
      )
    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken)
    const user = await fetchCurrentUser()
    const response = { accessToken, user }
    saveAuthSession(response)
    return response
  } catch (error) {
    clearAuthSession()
    throw error
  }
}

export function loadStoredBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Booking[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveStoredBookings(bookings: Booking[]): void {
  localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings))
}
