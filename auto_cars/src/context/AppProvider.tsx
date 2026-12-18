import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import type { Booking, LoginPayload, RegisterPayload, User } from '../types'
import { THEME_STORAGE_KEY } from '../services/api'
import {
  clearAuthSession,
  getStoredUser,
  loadStoredBookings,
  loginRequest,
  registerRequest,
  saveAuthSession,
  saveStoredBookings,
} from '../services/authService'
import { AppContext, type ThemeMode } from './appContext'

function getInitialTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // ignore storage errors
  }
  return 'dark'
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme)
  const [user, setUser] = useState<User | null>(() => getStoredUser())
  const [bookings, setBookings] = useState<Booking[]>(() => loadStoredBookings())
  const [wsConnected, setWsConnected] = useState<boolean>(true)

  // Keep <html> dark/light class synced for Tailwind v4 @custom-variant dark
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
      root.classList.remove('light')
    } else {
      root.classList.remove('dark')
      root.classList.add('light')
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // ignore storage errors
    }
  }, [theme])

  // Optional live WebSocket connection when VITE_WS_URL is explicitly provided
  useEffect(() => {
    const wsUrl = import.meta.env.VITE_WS_URL?.trim()
    if (!wsUrl) {
      return
    }

    let socket: WebSocket | null = null
    try {
      socket = new WebSocket(wsUrl)
      socket.onopen = () => setWsConnected(true)
      socket.onclose = () => setWsConnected(false)
      socket.onerror = () => setWsConnected(false)
    } catch {
      queueMicrotask(() => setWsConnected(false))
    }

    return () => {
      socket?.close()
    }
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  const login = useCallback(async (payload: LoginPayload) => {
    const response = await loginRequest(payload)
    saveAuthSession(response)
    setUser(response.user)
  }, [])

  const register = useCallback(async (payload: RegisterPayload) => {
    const response = await registerRequest(payload)
    saveAuthSession(response)
    setUser(response.user)
  }, [])

  const logout = useCallback(() => {
    clearAuthSession()
    setUser(null)
  }, [])

  const addBooking = useCallback(
    (input: Omit<Booking, 'id' | 'status' | 'createdAt'>): Booking => {
      const booking: Booking = {
        ...input,
        id: `bk-${Date.now().toString(36)}`,
        status: 'Confirmed',
        createdAt: new Date().toISOString(),
      }
      setBookings((prev) => {
        const next = [booking, ...prev]
        saveStoredBookings(next)
        return next
      })
      return booking
    },
    [],
  )

  const cancelBooking = useCallback((bookingId: string) => {
    setBookings((prev) => {
      const next = prev.map((item) =>
        item.id === bookingId ? { ...item, status: 'Cancelled' as const } : item,
      )
      saveStoredBookings(next)
      return next
    })
  }, [])

  const value = useMemo(
    () => ({
      theme,
      toggleTheme,
      wsConnected,
      user,
      isAuthenticated: Boolean(user),
      bookings,
      login,
      register,
      logout,
      addBooking,
      cancelBooking,
    }),
    [
      theme,
      toggleTheme,
      wsConnected,
      user,
      bookings,
      login,
      register,
      logout,
      addBooking,
      cancelBooking,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
