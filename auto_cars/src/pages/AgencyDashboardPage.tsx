import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import axios from 'axios'
import {
  Calendar,
  CarFront,
  CheckCircle2,
  LogOut,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react'
import type { Agency, Booking, FleetCar, FuelType, TransmissionType } from '../types'
import { CarImage } from '../components/ui/CarImage'
import {
  createAgency,
  createAgencyCar,
  deleteAgencyCar,
  fetchAgencyBookings,
  fetchAgencyCars,
  fetchMyAgency,
  setCarAvailability,
} from '../services/agencyService'
import { getApiErrorMessage } from '../services/api'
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
  city: string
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
  city: 'Casablanca',
  image: '',
  description: '',
  features: '',
}

const inputClassName =
  'mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1120] dark:text-white'
// The same cities the AI chat can filter on.
const CITIES = ['Casablanca', 'Rabat', 'Marrakech', 'Tangier', 'Agadir', 'Fes']
const MAX_VEHICLE_YEAR = new Date().getFullYear() + 1

export function AgencyDashboardPage() {
  const { user, logout } = useApp()
  const navigate = useNavigate()
  const [form, setForm] = useState(INITIAL_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [agency, setAgency] = useState<Agency | null>(null)
  const [agencyForm, setAgencyForm] = useState({ name: '', city: 'Casablanca' })
  const [cars, setCars] = useState<FleetCar[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    const load = async () => {
      try {
        const myAgency = await fetchMyAgency(signal)
        if (myAgency) {
          const [myCars, myBookings] = await Promise.all([
            fetchAgencyCars(myAgency.id, signal),
            fetchAgencyBookings(myAgency.id, signal),
          ])
          setCars(myCars)
          setBookings(myBookings)
          setForm((previous) => ({ ...previous, city: myAgency.city }))
        }
        setAgency(myAgency)
      } catch (error) {
        if (!signal.aborted) {
          setFormError(getApiErrorMessage(error, 'Could not load your agency.'))
        }
      } finally {
        if (!signal.aborted) setIsLoading(false)
      }
    }

    void load()
    return () => controller.abort()
  }, [])

  const activeBookings = bookings.filter((booking) => booking.status !== 'Cancelled')

  // Every change follows the same steps: clear the messages, call the API, show the result.
  const save = async (action: () => Promise<string>) => {
    setFormError(null)
    setNotice(null)
    setIsSaving(true)
    try {
      setNotice(await action())
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Could not save this change.'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleCreateAgency = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void save(async () => {
      const created = await createAgency(agencyForm)
      setAgency(created)
      setForm((previous) => ({ ...previous, city: created.city }))
      return `${created.name} is ready. You can publish your first car.`
    })
  }

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  const handlePublish = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setNotice(null)
    if (!agency) return

    const make = form.make.trim()
    const model = form.model.trim()
    if (!make || !model || !form.description.trim()) {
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

    void save(async () => {
      const car = await createAgencyCar(agency.id, {
        title: `${make} ${model}`,
        make,
        model,
        category: form.category.trim() || 'Agency Listing',
        year,
        pricePerDay,
        fuel: form.fuel,
        transmission: form.transmission,
        seats,
        horsepower,
        rangeOrConsumption: form.rangeOrConsumption.trim() || null,
        city: form.city,
        imageUrl: form.image.trim() || null,
        description: form.description.trim(),
        features: form.features
          .split('\n')
          .map((feature) => feature.trim())
          .filter(Boolean),
      })
      setCars((previous) => [...previous, car])
      setForm({ ...INITIAL_FORM, city: agency.city })
      return `${car.title} is now published in the showroom catalog.`
    })
  }

  const handleAvailability = (car: FleetCar) => {
    if (!agency) return
    void save(async () => {
      const updated = await setCarAvailability(agency.id, car.id, !car.isAvailable)
      setCars((previous) => previous.map((item) => (item.id === car.id ? updated : item)))
      return `${car.title} is now ${updated.isAvailable ? 'available' : 'marked as rented'}.`
    })
  }

  const handleRemove = (car: FleetCar) => {
    if (!agency) return
    void save(async () => {
      try {
        await deleteAgencyCar(agency.id, car.id)
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 409) {
          throw new Error('This car has bookings, so it cannot be removed. Mark it as rented instead.', {
            cause: error,
          })
        }
        throw error
      }
      setCars((previous) => previous.filter((item) => item.id !== car.id))
      return `${car.title} has been removed from the showroom catalog.`
    })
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
            {agency ? `${agency.name} · ${agency.city}` : 'Publish your fleet and review reservations.'}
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
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:text-rose-600 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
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

      {isLoading ? (
        <p className="mt-8 text-sm text-slate-500 dark:text-slate-400">Loading your agency…</p>
      ) : !agency ? (
        <section className="mt-8 max-w-md rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#111827]">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Create your agency
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            You need an agency before you can publish cars.
          </p>
          <form onSubmit={handleCreateAgency} className="mt-5 space-y-3">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Agency name *
              <input
                required
                maxLength={150}
                value={agencyForm.name}
                onChange={(event) =>
                  setAgencyForm({ ...agencyForm, name: event.target.value })
                }
                className={inputClassName}
                placeholder="Atlas Rentals"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              City *
              <select
                value={agencyForm.city}
                onChange={(event) =>
                  setAgencyForm({ ...agencyForm, city: event.target.value })
                }
                className={inputClassName}
              >
                {CITIES.map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={isSaving}
              className="w-full cursor-pointer rounded-xl bg-orange-500 py-3 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Create agency
            </button>
          </form>
        </section>
      ) : (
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
                City *
                <select
                  value={form.city}
                  onChange={(event) => setForm({ ...form, city: event.target.value })}
                  className={inputClassName}
                >
                  {CITIES.map((city) => (
                    <option key={city}>{city}</option>
                  ))}
                </select>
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
              Image URL
              <input
                type="url"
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
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              Publish listing
            </button>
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
                  {cars.length} published {cars.length === 1 ? 'car' : 'cars'}
                </p>
              </div>
              <Link
                to="/cars"
                className="text-xs font-semibold text-orange-500 hover:underline"
              >
                View catalog
              </Link>
            </div>
            {cars.length === 0 ? (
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
                {cars.map((car) => (
                  <article
                    key={car.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#0f172a]"
                  >
                    <CarImage
                      src={car.imageUrl}
                      alt={car.title}
                      className="h-24 w-full shrink-0 rounded-lg sm:w-32"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {car.title}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <MapPin className="h-3.5 w-3.5" />
                        {car.pickupLocation ?? car.city}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-orange-500">
                        ${car.pricePerDay}/day
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        to={`/cars/${car.carId}`}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleAvailability(car)}
                        className="cursor-pointer rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200"
                      >
                        {car.isAvailable ? 'Mark rented' : 'Mark available'}
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleRemove(car)}
                        aria-label={`Remove ${car.title}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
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
                  {activeBookings.length} {activeBookings.length === 1 ? 'booking' : 'bookings'}
                </p>
              </div>
            </div>
            {activeBookings.length === 0 ? (
              <p className="mt-5 rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 dark:bg-[#0f172a] dark:text-slate-400">
                No bookings for your listings yet.
              </p>
            ) : (
              <div className="mt-5 space-y-3">
                {activeBookings.map((booking) => (
                  <article
                    key={booking.id}
                    className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0f172a]"
                  >
                    <CarImage
                      src={booking.carImage}
                      alt={booking.carName}
                      className="h-16 w-20 shrink-0 rounded-lg"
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
      )}
    </div>
  )
}
