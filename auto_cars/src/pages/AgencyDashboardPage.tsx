import { Button } from '../components/ui/Button'
import { type FormEvent, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  Calendar,
  CarFront,
  CheckCircle2,
  LogOut,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react'
import type { Car, FuelType, TransmissionType } from '../types'
import { useApp } from '../context/appContext'

interface CarFormState {
  make: string
  model: string
  category: string
  year: string
  pricePerDay: string
  fuel: FuelType
  transmission: TransmissionType
  seats: string
  horsepower: string
  rangeOrConsumption: string
  location: string
  image: string
  description: string
  features: string
}

const INITIAL_FORM: CarFormState = {
  make: '',
  model: '',
  category: '',
  year: String(new Date().getFullYear()),
  pricePerDay: '',
  fuel: 'Petrol',
  transmission: 'Automatic',
  seats: '5',
  horsepower: '',
  rangeOrConsumption: '',
  location: '',
  image: '',
  description: '',
  features: '',
}

const inputClassName =
  'mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1120] dark:text-white'
const MAX_VEHICLE_YEAR = new Date().getFullYear() + 1

export function AgencyDashboardPage() {
  const { user, bookings, publishedCars, publishCar, removePublishedCar, logout } =
    useApp()
  const navigate = useNavigate()
  const [form, setForm] = useState(INITIAL_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const ownedCars = useMemo(
    () => publishedCars.filter((car) => car.ownerId === user?.id),
    [publishedCars, user?.id],
  )
  const ownedCarIds = useMemo(
    () => new Set(ownedCars.map((car) => car.id)),
    [ownedCars],
  )
  const carBookings = bookings.filter((booking) => ownedCarIds.has(booking.carId))

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  const handlePublish = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setNotice(null)
    if (!user) return

    const make = form.make.trim()
    const model = form.model.trim()
    if (!make || !model || !form.location.trim() || !form.description.trim()) {
      setFormError('Complete all required vehicle details before publishing.')
      return
    }

    const pricePerDay = Number(form.pricePerDay)
    const year = Number(form.year)
    const seats = Number(form.seats)
    const horsepower = Number(form.horsepower)
    if (
      !Number.isFinite(pricePerDay) ||
      pricePerDay <= 0 ||
      !Number.isInteger(year) ||
      year < 1886 ||
      year > MAX_VEHICLE_YEAR ||
      !Number.isInteger(seats) ||
      seats < 1 ||
      !Number.isFinite(horsepower) ||
      horsepower <= 0
    ) {
      setFormError('Enter a valid year, daily price, seat count, and horsepower.')
      return
    }

    const name = `${make} ${model}`
    const car: Omit<Car, 'id' | 'ownerId'> = {
      make,
      model,
      name,
      category: form.category.trim() || 'Agency Listing',
      year,
      pricePerDay,
      fuel: form.fuel,
      transmission: form.transmission,
      seats,
      horsepower,
      rangeOrConsumption: form.rangeOrConsumption.trim() || 'Not specified',
      location: form.location.trim(),
      rating: 5,
      reviewCount: 0,
      status: 'Available',
      image: form.image.trim(),
      description: form.description.trim(),
      features: form.features
        .split('\n')
        .map((feature) => feature.trim())
        .filter(Boolean),
      featured: false,
    }

    try {
      publishCar(car, user.id)
      setForm(INITIAL_FORM)
      setNotice(`${name} is now published in the showroom catalog.`)
    } catch {
      setFormError('Could not save the listing. Check browser storage and try again.')
    }
  }

  const handleRemove = (carId: string) => {
    if (!user) return
    setFormError(null)
    setNotice(null)
    try {
      removePublishedCar(carId, user.id)
      setNotice('The listing has been removed from the showroom catalog.')
    } catch {
      setFormError('Could not remove the listing. Check browser storage and try again.')
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-orange-600 uppercase dark:text-orange-400">
            Agency owner
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Welcome, {user?.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Publish your fleet, remove listings, and review reservations.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/cars"
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
          >
            <CarFront className="h-4 w-4" />
            Browse &amp; book cars
          </Link>
          <Button
            type="button"
            onClick={handleLogout}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:text-rose-600 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </div>

      {(notice || formError) && (
        <div
          role={formError ? 'alert' : 'status'}
          className={`mt-6 rounded-xl border px-4 py-3 text-sm ${
            formError
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {formError || notice}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#111827] lg:col-span-2">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/15 text-orange-500">
              <Plus className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Publish a car
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add a vehicle to the public catalog.
              </p>
            </div>
          </div>

          <form onSubmit={handlePublish} className="mt-5 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Make *
                <input
                  required
                  value={form.make}
                  onChange={(event) => setForm({ ...form, make: event.target.value })}
                  className={inputClassName}
                  placeholder="Toyota"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Model *
                <input
                  required
                  value={form.model}
                  onChange={(event) => setForm({ ...form, model: event.target.value })}
                  className={inputClassName}
                  placeholder="Corolla"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Category
                <input
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value })
                  }
                  className={inputClassName}
                  placeholder="Compact"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Year *
                <input
                  type="number"
                  required
                  min="1886"
                  max={MAX_VEHICLE_YEAR}
                  value={form.year}
                  onChange={(event) => setForm({ ...form, year: event.target.value })}
                  className={inputClassName}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Price per day ($) *
                <input
                  type="number"
                  required
                  min="1"
                  value={form.pricePerDay}
                  onChange={(event) =>
                    setForm({ ...form, pricePerDay: event.target.value })
                  }
                  className={inputClassName}
                />
              </label>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Location *
                <input
                  required
                  value={form.location}
                  onChange={(event) =>
                    setForm({ ...form, location: event.target.value })
                  }
                  className={inputClassName}
                  placeholder="Casablanca"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Fuel
                <select
                  value={form.fuel}
                  onChange={(event) =>
                    setForm({ ...form, fuel: event.target.value as FuelType })
                  }
                  className={inputClassName}
                >
                  {['Electric', 'Hybrid', 'Petrol', 'Diesel'].map((fuel) => (
                    <option key={fuel}>{fuel}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Transmission
                <select
                  value={form.transmission}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      transmission: event.target.value as TransmissionType,
                    })
                  }
                  className={inputClassName}
                >
                  <option>Automatic</option>
                  <option>Manual</option>
                </select>
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Seats *
                <input
                  type="number"
                  required
                  min="1"
                  value={form.seats}
                  onChange={(event) => setForm({ ...form, seats: event.target.value })}
                  className={inputClassName}
                />
              </label>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Horsepower *
                <input
                  type="number"
                  required
                  min="1"
                  value={form.horsepower}
                  onChange={(event) =>
                    setForm({ ...form, horsepower: event.target.value })
                  }
                  className={inputClassName}
                />
              </label>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Efficiency
                <input
                  value={form.rangeOrConsumption}
                  onChange={(event) =>
                    setForm({ ...form, rangeOrConsumption: event.target.value })
                  }
                  className={inputClassName}
                  placeholder="6 L/100 km"
                />
              </label>
            </div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Image URL *
              <input
                type="url"
                required
                value={form.image}
                onChange={(event) => setForm({ ...form, image: event.target.value })}
                className={inputClassName}
                placeholder="https://example.com/car.jpg"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Description *
              <textarea
                required
                rows={3}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                className={inputClassName}
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Features (one per line)
              <textarea
                rows={2}
                value={form.features}
                onChange={(event) => setForm({ ...form, features: event.target.value })}
                className={inputClassName}
                placeholder={'Bluetooth audio\nParking sensors'}
              />
            </label>
            <Button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-semibold text-white hover:bg-orange-600"
            >
              <Plus className="h-4 w-4" />
              Publish listing
            </Button>
          </form>
        </section>

        <div className="space-y-8 lg:col-span-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#111827]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Your listings
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {ownedCars.length} published {ownedCars.length === 1 ? 'car' : 'cars'}
                </p>
              </div>
              <Link
                to="/cars"
                className="text-xs font-semibold text-orange-500 hover:underline"
              >
                View catalog
              </Link>
            </div>
            {ownedCars.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center dark:border-slate-700">
                <CarFront className="mx-auto h-9 w-9 text-slate-400" />
                <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No cars published yet
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Use the form to add your first agency listing.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {ownedCars.map((car) => (
                  <article
                    key={car.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#0f172a]"
                  >
                    <img
                      src={car.image}
                      alt={car.name}
                      className="h-24 w-full rounded-lg object-cover sm:w-32"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {car.name}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <MapPin className="h-3.5 w-3.5" />
                        {car.location}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-orange-500">
                        ${car.pricePerDay}/day
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        to={`/cars/${car.id}`}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                      >
                        View
                      </Link>
                      <Button
                        type="button"
                        onClick={() => handleRemove(car.id)}
                        aria-label={`Remove ${car.name}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#111827]">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Reservations for your cars
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {carBookings.length} {carBookings.length === 1 ? 'booking' : 'bookings'}
                </p>
              </div>
            </div>
            {carBookings.length === 0 ? (
              <p className="mt-5 rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 dark:bg-[#0f172a] dark:text-slate-400">
                No bookings for your listings yet.
              </p>
            ) : (
              <div className="mt-5 space-y-3">
                {carBookings.map((booking) => (
                  <article
                    key={booking.id}
                    className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0f172a]"
                  >
                    <img
                      src={booking.carImage}
                      alt={booking.carName}
                      className="h-16 w-20 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {booking.carName}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <Calendar className="h-3.5 w-3.5" />
                        {booking.pickupDate} → {booking.returnDate}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-orange-500">
                      ${booking.totalPrice}
                    </span>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
