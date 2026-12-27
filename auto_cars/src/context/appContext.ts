import { createContext, useContext } from 'react'
import type {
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
  sessionExpired: boolean
  profileSyncError: string | null
  login: (payload: LoginPayload) => Promise<User>
  register: (payload: RegisterPayload) => Promise<User>
  logout: () => void
}

export const AppContext = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) {
    throw new Error('useApp must be used inside <AppProvider>')
  }
  return ctx
}
