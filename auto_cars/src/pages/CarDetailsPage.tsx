import { Button } from '../components/ui/Button'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  ArrowLeft,
  BatteryCharging,
  Calendar,
  CarFront,
  CheckCircle2,
  Fuel,
  Gauge,
  MapPin,
  ShieldCheck,
  Star,
  Users,
  Zap,
} from 'lucide-react'
import type { Car } from '../types'
import { fetchCarById } from '../services/carService'
import { useApp } from '../context/appContext'

function toDateInputValue(offsetDays: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return date.toISOString().split('T')[0]
}

export function CarDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, addBooking, publishedCars } = useApp()

  const [loadedCar, setLoadedCar] = useState<Car | null>(null)
  const [loadedId, setLoadedId] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [imgErrorForId, setImgErrorForId] = useState<string | null>(null)

  const [pickupDate, setPickupDate] = useState(() => toDateInputValue(1))
  const [returnDate, setReturnDate] = useState(() => toDateInputValue(4))
  const [includeInsurance, setIncludeInsurance] = useState(true)
  const [formError, setFormError] = useState<string | null>(null)

  const car = publishedCars.find((item) => item.id === id) ?? loadedCar
  const isLoading = Boolean(id) && !car && loadedId !== id
  const imgError = imgErrorForId === id

  useEffect(() => {
    if (!id) return
    if (publishedCars.some((item) => item.id === id)) return
    const controller = new AbortController()

    fetchCarById(id, controller.signal)
      .then((found) => {
        if (!controller.signal.aborted) {
          setLoadedCar(found)
          setLoadedId(id)
          setLoadError(null)
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadedId(id)
          setLoadError(
            error instanceof Error ? error.message : 'Could not load vehicle.',
          )
        }
      })

    return () => controller.abort()
  }, [id, publishedCars])

  const dayCount = useMemo(() => {
    const start = new Date(pickupDate).getTime()
    const end = new Date(returnDate).getTime()
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0
    return Math.ceil((end - start) / (1000 * 60 * 60 * 24))
  }, [pickupDate, returnDate])

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl animate-pulse px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-5 w-32 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-[420px] rounded-2xl bg-slate-200 lg:col-span-8 dark:bg-slate-800" />
          <div className="h-[380px] rounded-2xl bg-slate-200 lg:col-span-4 dark:bg-slate-800" />
        </div>
      </div>
    )
  }

  if (!car) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <CarFront className="mx-auto h-12 w-12 text-orange-500" />
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">
          {loadError ? 'Could Not Load Vehicle' : 'Vehicle Not Found'}
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {loadError
            ? `The vehicle request failed: ${loadError}`
            : 'The requested vehicle could not be found in the showroom catalog.'}
        </p>
        <Link
          to="/cars"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalog
        </Link>
      </div>
    )
  }

  const baseTotal = dayCount * car.pricePerDay
  const insuranceFee = includeInsurance ? dayCount * 14 : 0
  const serviceFee = dayCount > 0 ? 18 : 0
  const grandTotal = baseTotal + insuranceFee + serviceFee
  const isAvailable = car.status === 'Available'

  const handleBookNow = () => {
    setFormError(null)
    if (dayCount <= 0) {
      setFormError('Please select a return date after the pick-up date.')
      return
    }

    if (!isAuthenticated) {
      navigate('/auth', { state: { from: `/cars/${car.id}` } })
      return
    }

    addBooking({
      carId: car.id,
      carName: car.name,
      carCategory: car.category,
      carImage: car.image,
      pickupDate,
      returnDate,
      days: dayCount,
      pricePerDay: car.pricePerDay,
      totalPrice: grandTotal,
      pickupLocation: car.location,
    })

    navigate('/dashboard', { state: { justBooked: car.name } })
  }

  const specs = [
    { icon: Fuel, label: 'Fuel', value: car.fuel },
    { icon: Gauge, label: 'Transmission', value: car.transmission },
    { icon: Calendar, label: 'Model Year', value: String(car.year) },
    { icon: Users, label: 'Seats', value: `${car.seats} passengers` },
    { icon: Zap, label: 'Output', value: `${car.horsepower} hp` },
    { icon: BatteryCharging, label: 'Efficiency', value: car.rangeOrConsumption },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <Link
        to="/cars"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-orange-500 dark:text-slate-400 dark:hover:text-orange-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </Link>

      <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left Details Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Hero Photo */}
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 shadow-lg dark:border-slate-800 dark:bg-slate-800">
            {imgError ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-800 to-slate-950 text-slate-400">
                <CarFront className="h-16 w-16 text-orange-500/70" />
                <span className="text-sm font-medium text-slate-300">{car.name}</span>
              </div>
            ) : (
              <img
                src={car.image}
                alt={car.name}
                onError={() => setImgErrorForId(id ?? null)}
                className="h-full w-full object-cover"
              />
            )}

            <span
              className={`absolute top-4 right-4 inline-flex items-center rounded-full px-3.5 py-1 text-xs font-semibold text-white shadow-md ${
                isAvailable ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            >
              {car.status}
            </span>
          </div>

          {/* Title & Location */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#111827]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold tracking-wider text-orange-500 uppercase dark:text-orange-400">
                {car.category}
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {car.rating.toFixed(1)}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  ({car.reviewCount} reviews)
                </span>
              </span>
            </div>

            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {car.name}
            </h1>

            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <MapPin className="h-4 w-4 text-orange-500" />
              {car.location}
            </p>

            <p className="mt-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {car.description}
            </p>

            {/* Spec Badges Grid */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {specs.map(({ icon: Icon, label, value }) => (
                <div
                  key={label}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0f172a]"
                >
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Icon className="h-3.5 w-3.5 text-orange-500" />
                    <span>{label}</span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Included Features */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#111827]">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Included Highlights
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {car.features.map((feature) => (
                <div
                  key={feature}
                  className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sticky Booking Calculator */}
        <aside className="lg:sticky lg:top-24 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 dark:border-slate-800/90 dark:bg-[#111827] dark:shadow-black/40">
            <div className="flex items-baseline justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  ${car.pricePerDay}
                </span>
                <span className="ml-1 text-sm text-slate-500 dark:text-slate-400">
                  /day
                </span>
              </div>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                  isAvailable
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                }`}
              >
                {car.status}
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="pickup-date"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Pick-up Date
                </label>
                <input
                  id="pickup-date"
                  type="date"
                  value={pickupDate}
                  min={toDateInputValue(0)}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1120] dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="return-date"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Return Date
                </label>
                <input
                  id="return-date"
                  type="date"
                  value={returnDate}
                  min={pickupDate || toDateInputValue(1)}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1120] dark:text-white"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0f172a]">
                <input
                  type="checkbox"
                  checked={includeInsurance}
                  onChange={(e) => setIncludeInsurance(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-orange-500"
                />
                <div className="flex-1 text-xs">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Comprehensive Coverage
                  </p>
                  <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                    +$14/day · Zero deductible protection
                  </p>
                </div>
              </label>
            </div>

            {/* Price Breakdown */}
            <div className="mt-5 space-y-2.5 border-t border-slate-200 pt-4 text-sm dark:border-slate-800">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>
                  ${car.pricePerDay} × {dayCount} {dayCount === 1 ? 'day' : 'days'}
                </span>
                <span>${baseTotal}</span>
              </div>
              {includeInsurance && (
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span>Comprehensive coverage</span>
                  <span>${insuranceFee}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>Showroom service fee</span>
                <span>${serviceFee}</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-900 dark:border-slate-800 dark:text-white">
                <span>Estimated Total</span>
                <span className="text-orange-500">${grandTotal}</span>
              </div>
            </div>

            {formError && (
              <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">
                {formError}
              </p>
            )}

            <Button
              type="button"
              onClick={handleBookNow}
              disabled={!isAvailable}
              className="mt-5 w-full cursor-pointer rounded-xl bg-orange-500 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:shadow-none"
            >
              {!isAvailable
                ? 'Currently Rented'
                : isAuthenticated
                  ? 'Confirm Booking'
                  : 'Sign In to Book'}
            </Button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              {isAuthenticated
                ? 'Booking will appear immediately in your Dashboard.'
                : 'You will be redirected to Sign In before confirming.'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
