import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import type { LoginPayload, RegisterPayload, User } from '../types'
import {
  getApiErrorMessage,
  SESSION_EXPIRED_EVENT,
  THEME_STORAGE_KEY,
} from '../services/api'
import {
  clearAuthSession,
  fetchCurrentUser,
  getStoredToken,
  getStoredUser,
  loginRequest,
  registerRequest,
  saveAuthSession,
} from '../services/authService'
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
  const [sessionExpired, setSessionExpired] = useState(false)
  const [profileSyncError, setProfileSyncError] = useState<string | null>(null)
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
    const token = getStoredToken()
    if (!token) return

    const controller = new AbortController()
    void fetchCurrentUser(controller.signal)
      .then((currentUser) => {
        if (controller.signal.aborted || getStoredToken() !== token) return
        saveAuthSession({ accessToken: token, user: currentUser })
        setUser(currentUser)
        setProfileSyncError(null)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && getStoredToken() === token) {
          setProfileSyncError(
            getApiErrorMessage(error, 'Could not refresh your account permissions.'),
          )
        }
      })

    return () => controller.abort()
  }, [])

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

  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null)
      setSessionExpired(true)
      setProfileSyncError(null)
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  const login = useCallback(async (payload: LoginPayload) => {
    const response = await loginRequest(payload)
    saveAuthSession(response)
    setUser(response.user)
    setSessionExpired(false)
    setProfileSyncError(null)
    return response.user
  }, [])

  const register = useCallback(async (payload: RegisterPayload) => {
    const response = await registerRequest(payload)
    saveAuthSession(response)
    setUser(response.user)
    setSessionExpired(false)
    setProfileSyncError(null)
    return response.user
  }, [])

  const logout = useCallback(() => {
    clearAuthSession()
    setUser(null)
    setSessionExpired(false)
    setProfileSyncError(null)
  }, [])

  const value = useMemo(
    () => ({
      theme,
      toggleTheme,
      wsConnected,
      user,
      isAuthenticated: Boolean(user),
      sessionExpired,
      profileSyncError,
      login,
      register,
      logout,
    }),
    [
      theme,
      toggleTheme,
      wsConnected,
      user,
      sessionExpired,
      profileSyncError,
      login,
      register,
      logout,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
