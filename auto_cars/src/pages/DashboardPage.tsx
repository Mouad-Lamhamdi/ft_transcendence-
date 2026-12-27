import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import {
  Calendar,
  CarFront,
  CheckCircle2,
  LogOut,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  XCircle,
} from 'lucide-react'
import { useApp } from '../context/appContext'
import type { Booking, User } from '../types'
import { CarImage } from '../components/ui/CarImage'
import { cancelBooking, fetchMyBookings } from '../services/bookingService'
import { fetchCurrentUser } from '../services/authService'
import { getApiErrorMessage } from '../services/api'

export function DashboardPage() {
  const { user, logout } = useApp()
  const [profile, setProfile] = useState<User | null>(user)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [isLoadingBookings, setIsLoadingBookings] = useState(true)
  const [bookingError, setBookingError] = useState<string | null>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const justBooked = (location.state as { justBooked?: string } | null)?.justBooked

  useEffect(() => {
    const controller = new AbortController()
    fetchCurrentUser(controller.signal)
      .then((currentUser) => {
        if (!controller.signal.aborted) setProfile(currentUser)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setProfileError(getApiErrorMessage(error, 'Could not load your profile.'))
        }
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchMyBookings(controller.signal)
      .then(setBookings)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setBookingError(getApiErrorMessage(error, 'Could not load your bookings.'))
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingBookings(false)
      })
    return () => controller.abort()
  }, [])

  const handleCancel = async (bookingId: string) => {
    setBookingError(null)
    try {
      const cancelled = await cancelBooking(bookingId)
      setBookings((previous) =>
        previous.map((booking) => (booking.id === bookingId ? cancelled : booking)),
      )
    } catch (error) {
      setBookingError(getApiErrorMessage(error, 'Could not cancel this booking.'))
    }
  }

  const activeBookings = bookings.filter((b) => b.status !== 'Cancelled')
  const cancelledBookings = bookings.filter((b) => b.status === 'Cancelled')
  const totalSpend = activeBookings.reduce((sum, b) => sum + b.totalPrice, 0)

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage your active reservations and showroom member profile.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex cursor-pointer items-center gap-2 self-start rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-rose-500/40 hover:text-rose-600 sm:self-auto dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:border-rose-500/40 dark:hover:text-rose-400"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Just Booked Banner */}
      {justBooked && (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
          <p>
            Reservation confirmed for <strong>{justBooked}</strong>! You can view or
            cancel it below anytime.
          </p>
        </div>
      )}

      {profileError && (
        <p role="alert" className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">
          {profileError}
        </p>
      )}

      {/* Main Grid */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Profile Sidebar */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#111827]">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-500">
                <UserIcon className="h-7 w-7" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold text-slate-900 dark:text-white">
                  {profile?.fullName || user?.fullName || 'Member'}
                </h2>
                <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                  <Sparkles className="h-3 w-3" />
                  Customer
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-200 pt-5 text-sm dark:border-slate-800">
              <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                <Mail className="h-4 w-4 text-orange-500" />
                <span className="truncate">{profile?.email || user?.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <span>
                  {profile?.memberSince ? `Member since ${profile.memberSince}` : 'Auto Cars member'}
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#0f172a]">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Active Trips
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                  {activeBookings.length}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#0f172a]">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Total Value
                </p>
                <p className="mt-1 text-2xl font-extrabold text-orange-500">
                  ${totalSpend}
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Bookings Panel */}
        <section className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#111827]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Active Bookings
              </h2>
              <Link
                to="/cars"
                className="text-xs font-semibold text-orange-500 hover:underline"
              >
                + Book Another Car
              </Link>
            </div>

            {bookingError && (
              <p role="alert" className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">
                {bookingError}
              </p>
            )}

            {isLoadingBookings ? (
              <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">
                Loading bookings…
              </p>
            ) : activeBookings.length === 0 ? (
              <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-slate-700">
                <CarFront className="h-10 w-10 text-slate-400" />
                <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No active bookings yet
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Browse the showroom catalog and reserve your next drive.
                </p>
                <Link
                  to="/cars"
                  className="mt-4 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
                >
                  Explore Catalog
                </Link>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {activeBookings.map((booking) => (
                  <article
                    key={booking.id}
                    className="flex flex-col gap-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#0f172a]"
                  >
                    <CarImage
                      src={booking.carImage}
                      alt={booking.carName}
                      className="h-28 w-full shrink-0 rounded-lg sm:h-24 sm:w-36"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-orange-500">
                          {booking.carCategory}
                        </span>
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {booking.status}
                        </span>
                      </div>
                      <Link
                        to={`/cars/${booking.carId}`}
                        className="mt-1 block truncate text-base font-bold text-slate-900 hover:text-orange-500 dark:text-white"
                      >
                        {booking.carName}
                      </Link>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {booking.pickupDate} → {booking.returnDate} ({booking.days}d)
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {booking.pickupLocation}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <p className="text-xl font-extrabold text-slate-900 dark:text-white">
                        ${booking.totalPrice}
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleCancel(booking.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-500/20 dark:text-rose-400"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {cancelledBookings.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#111827]">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Cancelled History
              </h2>
              <div className="mt-4 space-y-3">
                {cancelledBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm opacity-75 dark:border-slate-800 dark:bg-[#0f172a]"
                  >
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        {booking.carName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {booking.pickupDate} → {booking.returnDate}
                      </p>
                    </div>
                    <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                      Cancelled
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
