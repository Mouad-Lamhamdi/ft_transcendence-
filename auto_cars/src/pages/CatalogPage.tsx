import { useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  CircleAlert,
  Fuel,
  Gauge,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import type { Car, CarFilters, FuelType, TransmissionType } from '../types'
import { fetchCars, filterAndSortCars } from '../services/carService'
import { CarCard } from '../components/ui/CarCard'
import { Button } from '../components/ui/Button'
import { Pagination } from '../components/ui/Pagination'
import { SkeletonGrid } from '../components/ui/Skeleton'
import { getApiErrorMessage } from '../services/api'

const PAGE_SIZE = 6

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
  const [cars, setCars] = useState<Car[]>([])
  const [filters, setFilters] = useState<CarFilters>(INITIAL_FILTERS)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    const controller = new AbortController()

    fetchCars(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setCars(data)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(getApiErrorMessage(error, 'Could not load the car catalog.'))
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [])

  const filteredCars = useMemo(
    () => filterAndSortCars(cars, filters),
    [cars, filters],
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
              : `Showing ${filteredCars.length} vehicles`}
          </p>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              onClick={handleReset}
              className="shrink-0 px-3 py-2"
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
        {loadError ? (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{loadError}</p>
          </div>
        ) : isLoading ? (
          <SkeletonGrid count={6} />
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
              variant="primary"
              onClick={handleReset}
              className="mt-5 px-4 py-2"
            >
              Reset All Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleCars.map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        )}
      </div>
      {!isLoading && filteredCars.length > 0 && (
        <Pagination
          currentPage={activePage}
          pageCount={pageCount}
          onPageChange={setCurrentPage}
        />
      )}
    </div>
  )
}
