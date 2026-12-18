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
  delay,
  TOKEN_STORAGE_KEY,
  USE_LIVE_API,
  USER_STORAGE_KEY,
} from './api'

function createDemoUser(email: string, fullName?: string): User {
  const nameFromEmail = email
    .split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())

  return {
    id: `usr_${email.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'demo'}`,
    fullName: fullName?.trim() || nameFromEmail || 'Auto Cars Member',
    email: email.trim().toLowerCase(),
    memberSince: '2026',
    preferredFuel: 'Electric',
    tier: 'Showroom Plus',
  }
}

export function getStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as User
  } catch {
    return null
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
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
  if (USE_LIVE_API) {
    try {
      const { data } = await api.post<AuthResponse>('/auth/login', payload)
      if (data?.accessToken && data?.user) {
        return data
      }
    } catch {
      // Fall back to local demo session if backend is unavailable
    }
  }

  await delay(420)
  return {
    accessToken: `demo.jwt.${btoa(payload.email).replace(/=+$/, '')}`,
    user: createDemoUser(payload.email),
  }
}

export async function registerRequest(
  payload: RegisterPayload,
): Promise<AuthResponse> {
  if (USE_LIVE_API) {
    try {
      const { data } = await api.post<AuthResponse>('/auth/register', payload)
      if (data?.accessToken && data?.user) {
        return data
      }
    } catch {
      // Fall back to local demo session if backend is unavailable
    }
  }

  await delay(500)
  return {
    accessToken: `demo.jwt.${btoa(payload.email).replace(/=+$/, '')}`,
    user: createDemoUser(payload.email, payload.fullName),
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
