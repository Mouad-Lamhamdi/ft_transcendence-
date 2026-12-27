import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowRight,
  Bot,
  CarFront,
  CircleAlert,
  ShieldCheck,
} from 'lucide-react'
import type { Car } from '../types'
import { fetchCars } from '../services/carService'
import { CarImage } from '../components/ui/CarImage'
import { CarCard } from '../components/ui/CarCard'
import { SkeletonGrid } from '../components/ui/Skeleton'
import { HelperWidget } from '../components/chat/HelperWidget'
import { getApiErrorMessage } from '../services/api'

export function LandingPage() {
  const [featuredCars, setFeaturedCars] = useState<Car[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchCars(controller.signal)
      .then((cars) => {
        const featured = cars.filter((car) => car.featured)
        setFeaturedCars((featured.length ? featured : cars).slice(0, 3))
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(getApiErrorMessage(error, 'Could not load featured cars.'))
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })
    return () => controller.abort()
  }, [])

  const highlightCar = featuredCars[0]

  return (
    <div className="relative">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800/80">
        {/* Subtle Showroom Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-orange-500/15 blur-3xl dark:bg-orange-500/12"
        />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:px-8">
          {/* Left Copy */}
          <div className="lg:col-span-7">
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Drive smarter with{' '}
              <span className="bg-gradient-to-r from-orange-500 to-amber-400 bg-clip-text text-transparent">
                Auto Cars
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Skip the guesswork. Browse curated cars, compare transparent daily pricing, and let our AI assistant match you with the right vehicle in seconds.
            </p>

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/cars"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition-all hover:bg-orange-600 hover:shadow-orange-500/35"
              >
                <CarFront className="h-4 w-4" />
                <span>Browse Fleet</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/ai-chat"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition-colors hover:border-orange-500/50 hover:text-orange-600 dark:border-slate-700 dark:bg-[#111827] dark:text-white dark:hover:border-orange-500/50 dark:hover:text-orange-400"
              >
                <Bot className="h-4 w-4 text-orange-500" />
                <span>Try AI Showroom Chat</span>
              </Link>
            </div>

          </div>

          {/* Right Highlight Card Stack */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/10 dark:border-slate-800 dark:bg-[#111827] dark:shadow-black/50">
              <div className="relative aspect-[16/11] overflow-hidden rounded-2xl bg-slate-900">
                {highlightCar ? (
                  <>
                    <CarImage
                      src={highlightCar.image}
                      alt={highlightCar.name}
                      className="h-full w-full"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120]/90 via-transparent to-transparent" />
                    <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-4">
                      <div>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white ${highlightCar.status === 'Available' ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                          {highlightCar.status}
                        </span>
                        <h2 className="mt-2 text-lg font-bold text-white">
                          {highlightCar.name}
                        </h2>
                        <p className="text-xs text-slate-300">
                          {highlightCar.category} · {highlightCar.horsepower} hp
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-extrabold text-white">
                          ${highlightCar.pricePerDay}
                        </p>
                        <p className="text-[11px] text-slate-300">per day</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex h-full items-center justify-center px-6 text-center text-sm text-slate-300">
                    {isLoading
                      ? 'Loading showroom vehicles…'
                      : 'No vehicles are available to feature right now.'}
                  </div>
                )}
              </div>

              <div className="mt-2 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 dark:bg-[#0f172a]">
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  <span>Full insurance & instant cancellation included</span>
                </div>
                {highlightCar && (
                  <Link
                    to={`/cars/${highlightCar.id}`}
                    className="text-xs font-semibold text-orange-500 hover:text-orange-400"
                  >
                    Inspect →
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Cars Strip */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-orange-500 uppercase">
              Curated Selection
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Featured Showroom Vehicles
            </h2>
          </div>

          <Link
            to="/cars"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-500 transition-colors hover:text-orange-600 dark:text-orange-400 dark:hover:text-orange-300"
          >
            <span>View Full Catalog</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadError ? (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{loadError}</p>
          </div>
        ) : isLoading ? (
          <SkeletonGrid count={3} />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredCars.map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        )}
      </section>

      {/* Floating Project Helper Chat Widget */}
      <HelperWidget />
    </div>
  )
}
