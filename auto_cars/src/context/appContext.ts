import { createContext, useContext } from 'react'
import type {
  Booking,
  Car,
  LoginPayload,
  RegisterPayload,
  User,
} from '../types'

export type ThemeMode = 'dark' | 'light'

export interface AppContextValue {
  theme: ThemeMode
  toggleTheme: () => void
  wsConnected: boolean
  user: User | null
  isAuthenticated: boolean
  bookings: Booking[]
  publishedCars: Car[]
  login: (payload: LoginPayload) => Promise<User>
  register: (payload: RegisterPayload) => Promise<User>
  logout: () => void
  addBooking: (booking: Omit<Booking, 'id' | 'status' | 'createdAt'>) => Booking
  cancelBooking: (bookingId: string) => void
  publishCar: (car: Omit<Car, 'id' | 'ownerId'>, ownerId: string) => void
  removePublishedCar: (carId: string, ownerId: string) => void
}

export const AppContext = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) {
    throw new Error('useApp must be used inside <AppProvider>')
  }
  return ctx
}
