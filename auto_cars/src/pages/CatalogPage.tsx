import { useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  Fuel,
  Gauge,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import type { Car, CarFilters, FuelType, TransmissionType } from '../types'
import { fetchCars, filterAndSortCars } from '../services/carService'
import { CarCard } from '../components/ui/CarCard'
import { SkeletonGrid } from '../components/ui/Skeleton'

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
  const [previewSkeleton, setPreviewSkeleton] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    fetchCars(controller.signal)
      .then((data) => {
        setCars(data)
      })
      .catch(() => {
        // Ignore abort errors
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [])

  const filteredCars = useMemo(() => filterAndSortCars(cars, filters), [cars, filters])
  const showSkeleton = isLoading || previewSkeleton

  const handleReset = () => {
    setFilters(INITIAL_FILTERS)
    setPreviewSkeleton(false)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Catalog
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Showing {showSkeleton ? '…' : filteredCars.length} of {cars.length || 6}{' '}
            vehicles
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewSkeleton((prev) => !prev)}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
              previewSkeleton
                ? 'border-orange-500/40 bg-orange-500/15 text-orange-600 dark:text-orange-400'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700/80 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${previewSkeleton ? 'animate-spin' : ''}`} />
            <span>
              {previewSkeleton ? 'Show Live Results' : 'Preview Skeleton Loading'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-transparent px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-7 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800/90 dark:bg-[#111827]">
        {/* Search Input */}
        <label className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, search: e.target.value }))
            }
            placeholder="Search make, model..."
            aria-label="Search vehicles"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-800 dark:bg-[#0b1120] dark:text-white dark:placeholder:text-slate-500"
          />
        </label>

        {/* Fuel Filter */}
        <label className="relative flex items-center">
          <Fuel className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <select
            aria-label="Filter by fuel type"
            value={filters.fuel}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                fuel: e.target.value as FuelType | 'All',
              }))
            }
            className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-9 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-800 dark:bg-[#0b1120] dark:text-white"
          >
            {FUEL_OPTIONS.map((fuel) => (
              <option key={fuel} value={fuel}>
                Fuel: {fuel}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-slate-400" />
        </label>

        {/* Transmission Filter */}
        <label className="relative flex items-center">
          <Gauge className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <select
            aria-label="Filter by transmission"
            value={filters.transmission}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                transmission: e.target.value as TransmissionType | 'All',
              }))
            }
            className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-9 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-800 dark:bg-[#0b1120] dark:text-white"
          >
            {TRANSMISSION_OPTIONS.map((trans) => (
              <option key={trans} value={trans}>
                Transmission: {trans}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-slate-400" />
        </label>

        {/* Sort */}
        <label className="relative flex items-center">
          <SlidersHorizontal className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <select
            aria-label="Sort vehicles"
            value={filters.sort}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                sort: e.target.value as CarFilters['sort'],
              }))
            }
            className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-9 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-800 dark:bg-[#0b1120] dark:text-white"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Sort: Price (Low to High)</option>
            <option value="price-desc">Sort: Price (High to Low)</option>
            <option value="rating">Sort: Highest Rated</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-slate-400" />
        </label>
      </div>

      {/* Vehicle Grid */}
      <div className="mt-8">
        {showSkeleton ? (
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
            <button
              type="button"
              onClick={handleReset}
              className="mt-5 cursor-pointer rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-600"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCars.map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
