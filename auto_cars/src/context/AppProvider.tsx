import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import type { Booking, Car, LoginPayload, RegisterPayload, User } from '../types'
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
import { loadPublishedCars, savePublishedCars } from '../services/carService'
import { AppContext, type ThemeMode } from './appContext'

function getInitialTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
  }
  return 'dark'
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme)
  const [user, setUser] = useState<User | null>(() => getStoredUser())
  const [bookings, setBookings] = useState<Booking[]>(() => loadStoredBookings())
  const [publishedCars, setPublishedCars] = useState<Car[]>(() => loadPublishedCars())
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
    }
  }, [theme])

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
    return response.user
  }, [])

  const register = useCallback(async (payload: RegisterPayload) => {
    const response = await registerRequest(payload)
    saveAuthSession(response)
    setUser(response.user)
    return response.user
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

  const publishCar = useCallback(
    (car: Omit<Car, 'id' | 'ownerId'>, ownerId: string) => {
      const publishedCar: Car = {
        ...car,
        id: `agency-${Date.now().toString(36)}`,
        ownerId,
      }
      const next = [publishedCar, ...publishedCars]
      savePublishedCars(next)
      setPublishedCars(next)
    },
    [publishedCars],
  )

  const removePublishedCar = useCallback(
    (carId: string, ownerId: string) => {
      const next = publishedCars.filter(
        (car) => car.id !== carId || car.ownerId !== ownerId,
      )
      savePublishedCars(next)
      setPublishedCars(next)
    },
    [publishedCars],
  )

  const value = useMemo(
    () => ({
      theme,
      toggleTheme,
      wsConnected,
      user,
      isAuthenticated: Boolean(user),
      bookings,
      publishedCars,
      login,
      register,
      logout,
      addBooking,
      cancelBooking,
      publishCar,
      removePublishedCar,
    }),
    [
      theme,
      toggleTheme,
      wsConnected,
      user,
      bookings,
      publishedCars,
      login,
      register,
      logout,
      addBooking,
      cancelBooking,
      publishCar,
      removePublishedCar,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
