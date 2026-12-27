import axios from 'axios'

export const TOKEN_STORAGE_KEY = 'auto_cars_jwt_token'
export const USER_STORAGE_KEY = 'auto_cars_user'
export const THEME_STORAGE_KEY = 'auto_cars_theme'

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8000/api/v1'

export const SESSION_EXPIRED_EVENT = 'auto_cars_session_expired'
export const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please sign in again.'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function expireSession(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  localStorage.removeItem(USER_STORAGE_KEY)
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const isLogin = axios.isAxiosError(error) && error.config?.url === '/auth/login'
    if (axios.isAxiosError(error) && error.response?.status === 401 && !isLogin) {
      expireSession()
      return Promise.reject(new ApiError(401, SESSION_EXPIRED_MESSAGE))
    }
    return Promise.reject(error)
  },
)

/** FastAPI sends `detail` as text, or as a list for validation errors. */
export function readErrorDetail(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null
  const { detail } = data as { detail?: unknown }
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item: { msg?: unknown }) => item?.msg)
      .filter((message) => typeof message === 'string')
    if (messages.length) return messages.join('. ')
  }
  return null
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ERR_NETWORK') {
      return `Cannot reach the API at ${API_BASE_URL}. Check that the backend is running, that this URL is reachable from the browser, and that CORS allows the frontend origin.`
    }
    const responseData = error.response?.data
    if (typeof responseData === 'string' && responseData.trim()) {
      return responseData
    }
    const detail = readErrorDetail(responseData)
    if (detail) return detail
    if (error.message) return error.message
  }
  return error instanceof Error && error.message ? error.message : fallback
}
