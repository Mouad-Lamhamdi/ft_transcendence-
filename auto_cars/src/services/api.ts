import axios from 'axios'

export const TOKEN_STORAGE_KEY = 'auto_cars_jwt_token'
export const USER_STORAGE_KEY = 'auto_cars_user'
export const BOOKINGS_STORAGE_KEY = 'auto_cars_bookings'
export const PUBLISHED_CARS_STORAGE_KEY = 'auto_cars_published_cars'
export const THEME_STORAGE_KEY = 'auto_cars_theme'

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8000/api/v1'

export const USE_LIVE_API = Boolean(import.meta.env.VITE_API_BASE_URL?.trim())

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
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
      localStorage.removeItem(USER_STORAGE_KEY)
    }
    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ERR_NETWORK') {
      return `Cannot reach the API at ${API_BASE_URL}. Check that the backend is running, that this URL is reachable from the browser, and that CORS allows the frontend origin.`
    }
    const responseData = error.response?.data
    if (typeof responseData === 'string' && responseData.trim()) {
      return responseData
    }
    if (responseData && typeof responseData === 'object') {
      const details = responseData as Record<string, unknown>
      const message = details.detail ?? details.message ?? details.error
      if (typeof message === 'string' && message.trim()) return message
    }
    if (error.message) return error.message
  }
  return error instanceof Error && error.message ? error.message : fallback
}

export function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const timer = window.setTimeout(() => {
      resolve()
    }, ms)
    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}
