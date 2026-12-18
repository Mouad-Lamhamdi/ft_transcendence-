import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowRight,
  Bot,
  CarFront,
  Radio,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import type { Car } from '../types'
import { fetchCars } from '../services/carService'
import { CarCard } from '../components/ui/CarCard'
import { SkeletonGrid } from '../components/ui/Skeleton'
import { HelperWidget } from '../components/chat/HelperWidget'

const HIGHLIGHTS = [
  {
    icon: Radio,
    title: 'Live Fleet Status',
    description: 'Real-time availability synced over WebSockets so you never double-book.',
  },
  {
    icon: Bot,
    title: 'RAG AI Assistant',
    description: 'Streaming chat grounded directly in our vehicle specs with clickable citations.',
  },
  {
    icon: Sparkles,
    title: 'Smart Matching',
    description: 'Personalized recommendations tailored to budget, range, and driving style.',
  },
] as const

export function LandingPage() {
  const [featuredCars, setFeaturedCars] = useState<Car[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    fetchCars(controller.signal)
      .then((cars) => {
        setFeaturedCars(cars.filter((c) => c.featured).slice(0, 3))
      })
      .catch(() => {
        // Ignore aborted fetch
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })
    return () => controller.abort()
  }, [])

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
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400">
              <Zap className="h-3.5 w-3.5" />
              <span>Next-Gen Car Rental Showroom</span>
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Drive smarter with{' '}
              <span className="bg-gradient-to-r from-orange-500 to-amber-400 bg-clip-text text-transparent">
                Auto Cars
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Explore curated electric, hybrid, and performance vehicles with instant
              booking estimates, personalized recommendations, and a live RAG-powered AI
              concierge built for ft_transcendence.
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

            {/* Key Metrics */}
            <div className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-slate-200 pt-6 dark:border-slate-800">
              <div>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  6+
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Showroom Models
                </p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  4.8★
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Avg Fleet Rating
                </p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-emerald-500">Live</p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  WebSocket Sync
                </p>
              </div>
            </div>
          </div>

          {/* Right Highlight Card Stack */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/10 dark:border-slate-800 dark:bg-[#111827] dark:shadow-black/50">
              <div className="relative aspect-[16/11] overflow-hidden rounded-2xl bg-slate-900">
                <img
                  src="https://images.unsplash.com/photo-1614200187524-dc4b892acf16?auto=format&fit=crop&w=1200&q=85"
                  alt="Porsche Taycan 4S flagship electric vehicle"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120]/90 via-transparent to-transparent" />
                <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      Available Now
                    </span>
                    <h2 className="mt-2 text-lg font-bold text-white">
                      Porsche Taycan 4S
                    </h2>
                    <p className="text-xs text-slate-300">
                      Electric Luxury · 536 hp · 800V Fast Charge
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-extrabold text-white">$185</p>
                    <p className="text-[11px] text-slate-300">per day</p>
                  </div>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 dark:bg-[#0f172a]">
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  <span>Full insurance & instant cancellation included</span>
                </div>
                <Link
                  to="/cars/porsche-taycan-4s"
                  className="text-xs font-semibold text-orange-500 hover:text-orange-400"
                >
                  Inspect →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-200 bg-white p-6 transition-colors hover:border-orange-500/40 dark:border-slate-800/90 dark:bg-[#111827]"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/12 text-orange-500">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {description}
              </p>
            </div>
          ))}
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

        {isLoading ? (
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
