import { type FormEvent, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import {
  ArrowLeft,
  CarFront,
  Loader2,
  Lock,
  Mail,
  Moon,
  User as UserIcon,
  Sun,
} from 'lucide-react'
import { useApp } from '../context/appContext'
import { getApiErrorMessage, SESSION_EXPIRED_MESSAGE } from '../services/api'
import type { SignUpRole } from '../types'

type AuthMode = 'login' | 'signup'

interface FieldErrors {
  fullName?: string
  email?: string
  password?: string
}

export function AuthPage() {
  const { login, register, isAuthenticated, user, theme, toggleTheme, sessionExpired } = useApp()
  const navigate = useNavigate()
  const location = useLocation()

  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/dashboard'

  const [mode, setMode] = useState<AuthMode>('login')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<SignUpRole>('customer')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Runs after a login or a sign-up, and when a signed-in user opens this page.
  useEffect(() => {
    if (!isAuthenticated || !user) return
    const isDashboard =
      redirectTo === '/dashboard' || redirectTo === '/agency' || redirectTo === '/admin'
    const dashboard =
      user.role === 'admin'
        ? '/admin'
        : user.role === 'agency_owner'
          ? '/agency'
          : '/dashboard'
    navigate(isDashboard ? dashboard : redirectTo, { replace: true })
  }, [isAuthenticated, navigate, redirectTo, user])

  const validate = (): boolean => {
    const next: FieldErrors = {}
    if (mode === 'signup' && fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name (at least 2 characters).'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.'
    }
    if (!password) {
      next.password = 'Please enter your password.'
    } else if (mode === 'signup' && password.length < 8) {
      next.password = 'Password must be at least 8 characters.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitError(null)
    if (!validate()) return

    setIsSubmitting(true)
    try {
      if (mode === 'login') {
        await login({ email, password })
      } else {
        await register({ fullName, email, password, role })
      }
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, 'Authentication failed. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode)
    setErrors({})
    setSubmitError(null)
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 text-slate-900 sm:px-6 dark:bg-[#0b1120] dark:text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-orange-500/10 blur-3xl"
      />

      <div className="absolute top-5 right-5 left-5 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-500 dark:text-slate-300 dark:hover:text-orange-400"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to website</span>
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-amber-500 shadow-sm transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      <div className="relative w-full max-w-md">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 shadow-2xl shadow-slate-900/10 sm:p-8 dark:border-slate-800/90 dark:bg-[#111827] dark:shadow-black/40">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-lg shadow-orange-500/25">
            <CarFront className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {mode === 'login'
              ? 'Sign in to manage bookings.'
              : 'Join Auto Cars for instant showroom reservations.'}
          </p>
        </div>

        {sessionExpired && (
          <p role="status" className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-center text-xs text-amber-700 dark:text-amber-300">
            {SESSION_EXPIRED_MESSAGE}
          </p>
        )}

        {/* Mode Toggle */}
        <div className="mt-6 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0b1120]">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`cursor-pointer rounded-lg py-2 text-sm font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-orange-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`cursor-pointer rounded-lg py-2 text-sm font-semibold transition-colors ${
              mode === 'signup'
                ? 'bg-orange-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Form */}
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-6 space-y-4">
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-fullname"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Full Name
              </label>
              <div className="relative mt-1.5">
                <UserIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-fullname"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1120] dark:text-white dark:placeholder:text-slate-500"
                />
              </div>
              {errors.fullName && (
                <p className="mt-1 text-xs text-rose-500">{errors.fullName}</p>
              )}
            </div>
          )}

          {mode === 'signup' && (
            <fieldset>
              <legend className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                I am signing up as
              </legend>
              <div className="mt-1.5 grid grid-cols-2 gap-3">
                {([
                  ['customer', 'Customer', 'Browse and book cars'],
                  ['agency_owner', 'Agency owner', 'Manage car listings'],
                ] as const).map(([value, label, description]) => (
                  <label
                    key={value}
                    className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                      role === value
                        ? 'border-orange-500 bg-orange-500/5 focus-within:ring-2 focus-within:ring-orange-500'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 focus-within:ring-2 focus-within:ring-orange-500 dark:border-slate-700 dark:bg-[#0b1120] dark:hover:border-slate-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="signup-role"
                      value={value}
                      checked={role === value}
                      onChange={() => setRole(value)}
                      className="sr-only"
                    />
                    <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                      {label}
                    </span>
                    <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                      {description}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Email Address
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1120] dark:text-white dark:placeholder:text-slate-500"
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs text-rose-500">{errors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1120] dark:text-white dark:placeholder:text-slate-500"
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-rose-500">{errors.password}</p>
            )}
          </div>

          {submitError && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
          By continuing, you agree to our{' '}
          <Link to="/terms" className="text-orange-500 hover:underline">
            Terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="text-orange-500 hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
      </div>
    </main>
  )
}
