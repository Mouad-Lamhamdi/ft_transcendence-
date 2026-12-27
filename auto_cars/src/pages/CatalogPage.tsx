import { useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  Fuel,
  Gauge,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import type { Car, CarFilters, FuelType, TransmissionType } from '../types'
import { fetchCars, filterAndSortCars } from '../services/carService'
import { Button } from '../components/ui/Button'
import { CarCard } from '../components/ui/CarCard'
import { SkeletonGrid } from '../components/ui/Skeleton'
import { useApp } from '../context/appContext'

const PAGE_SIZE = 3

const INITIAL_FILTERS: CarFilters = {
  search: '',
  fuel: 'All',
  transmission: 'All',
  sort: 'featured',
}

const FUEL_OPTIONS: Array<FuelType | 'All'> = ['All', 'Electric', 'Hybrid', 'Petrol', 'Diesel']
const TRANSMISSION_OPTIONS: Array<TransmissionType | 'All'> = [
  'All',
  'Automatic',
  'Manual',
]

export function CatalogPage() {
  const { publishedCars } = useApp()
  const [cars, setCars] = useState<Car[]>([])
  const [filters, setFilters] = useState<CarFilters>(INITIAL_FILTERS)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    const controller = new AbortController()

    fetchCars(controller.signal)
      .then((data) => {
        setCars(data)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error ? error.message : 'Could not load vehicles.',
          )
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [])

  const catalogCars = useMemo(
    () => [...publishedCars, ...cars.filter((car) => !publishedCars.some((item) => item.id === car.id))],
    [cars, publishedCars],
  )
  const filteredCars = useMemo(
    () => filterAndSortCars(catalogCars, filters),
    [catalogCars, filters],
  )
  const pageCount = Math.ceil(filteredCars.length / PAGE_SIZE)
  const activePage = Math.min(currentPage, Math.max(pageCount, 1))
  const visibleCars = filteredCars.slice(
    (activePage - 1) * PAGE_SIZE,
    activePage * PAGE_SIZE,
  )
  const hasActiveFilters =
    filters.search !== INITIAL_FILTERS.search ||
    filters.fuel !== INITIAL_FILTERS.fuel ||
    filters.transmission !== INITIAL_FILTERS.transmission ||
    filters.sort !== INITIAL_FILTERS.sort

  const handleReset = () => {
    setFilters(INITIAL_FILTERS)
    setCurrentPage(1)
  }

  const updateFilters = (update: (previous: CarFilters) => CarFilters) => {
    setFilters(update)
    setCurrentPage(1)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-5 border-b border-slate-200 pb-7 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-orange-600 uppercase dark:text-orange-400">
            Auto Cars / The fleet
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Find a car for the road ahead
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Compare our rental cars by price, fuel type, and transmission to find the
            right fit for your trip.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <p
            className="text-sm text-slate-500 dark:text-slate-400"
            aria-live="polite"
          >
            {isLoading
              ? 'Loading vehicles…'
              : `Showing ${filteredCars.length} of ${catalogCars.length} vehicles`}
          </p>
          {hasActiveFilters && (
            <Button
              type="button"
              onClick={handleReset}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear filters</span>
            </Button>
          )}
        </div>
      </div>

      <section
        aria-labelledby="fleet-filters-heading"
        className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800/90 dark:bg-[#111827]"
      >
        <div className="mb-4">
          <h2
            id="fleet-filters-heading"
            className="text-sm font-semibold text-slate-900 dark:text-white"
          >
            Narrow your search
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Search by model or choose the details that matter to you.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Search
            <span className="relative mt-1.5 block">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) =>
                  updateFilters((prev) => ({ ...prev, search: e.target.value }))
                }
                placeholder="Make or model"
                aria-label="Search vehicles"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1120] dark:text-white dark:placeholder:text-slate-500"
              />
            </span>
          </label>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Fuel type
            <span className="relative mt-1.5 block">
              <Fuel className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                aria-label="Filter by fuel type"
                value={filters.fuel}
                onChange={(e) =>
                  updateFilters((prev) => ({
                    ...prev,
                    fuel: e.target.value as FuelType | 'All',
                  }))
                }
                className="w-full cursor-pointer appearance-none rounded-lg border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-9 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1120] dark:text-white"
              >
                {FUEL_OPTIONS.map((fuel) => (
                  <option key={fuel} value={fuel}>
                    {fuel === 'All' ? 'Any fuel type' : fuel}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </span>
          </label>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Transmission
            <span className="relative mt-1.5 block">
              <Gauge className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                aria-label="Filter by transmission"
                value={filters.transmission}
                onChange={(e) =>
                  updateFilters((prev) => ({
                    ...prev,
                    transmission: e.target.value as TransmissionType | 'All',
                  }))
                }
                className="w-full cursor-pointer appearance-none rounded-lg border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-9 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1120] dark:text-white"
              >
                {TRANSMISSION_OPTIONS.map((transmission) => (
                  <option key={transmission} value={transmission}>
                    {transmission === 'All' ? 'Any transmission' : transmission}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </span>
          </label>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Sort by
            <span className="relative mt-1.5 block">
              <SlidersHorizontal className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                aria-label="Sort vehicles"
                value={filters.sort}
                onChange={(e) =>
                  updateFilters((prev) => ({
                    ...prev,
                    sort: e.target.value as CarFilters['sort'],
                  }))
                }
                className="w-full cursor-pointer appearance-none rounded-lg border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-9 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1120] dark:text-white"
              >
                <option value="featured">Recommended</option>
                <option value="price-asc">Price: Low to high</option>
                <option value="price-desc">Price: High to low</option>
                <option value="rating">Highest rated</option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </span>
          </label>
        </div>
      </section>

      <div className="mt-8">
        {isLoading ? (
          <SkeletonGrid count={6} />
        ) : loadError ? (
          <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            Could not load the vehicle catalog: {loadError}
          </p>
        ) : filteredCars.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#111827]">
            <Search className="h-10 w-10 text-slate-400" />
            <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              No matching vehicles
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Try clearing one of your fuel, transmission, or search filters to view the
              full Auto Cars fleet.
            </p>
            <Button
              type="button"
              onClick={handleReset}
              className="mt-5 cursor-pointer rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-600"
            >
              Reset All Filters
            </Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visibleCars.map((car) => (
                <CarCard key={car.id} car={car} />
              ))}
            </div>
            {pageCount > 1 && (
              <nav
                aria-label="Car catalog pages"
                className="mt-8 flex items-center justify-center gap-2"
              >
                <Button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.max(page - 1, 1))}
                  disabled={activePage === 1}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Previous
                </Button>
                {Array.from({ length: pageCount }, (_, index) => index + 1).map(
                  (page) => (
                    <Button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      aria-current={page === activePage ? 'page' : undefined}
                      aria-label={`Page ${page}`}
                      className={`h-10 min-w-10 rounded-lg px-3 text-sm font-semibold transition-colors ${
                        page === activePage
                          ? 'bg-orange-500 text-white'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {page}
                    </Button>
                  ),
                )}
                <Button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.min(page + 1, pageCount))
                  }
                  disabled={activePage === pageCount}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Next
                </Button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  )
}
