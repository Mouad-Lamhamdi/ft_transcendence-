import { type ReactNode, useState } from 'react'
import { Link } from 'react-router'
import { Calendar, CarFront, Fuel, Gauge, Star } from 'lucide-react'
import type { Car } from '../../types'

interface CarCardProps {
  car: Car
  topSlot?: ReactNode
  bottomSlot?: ReactNode
}

export function CarCard({ car, topSlot, bottomSlot }: CarCardProps) {
  const [imgError, setImgError] = useState(false)
  const isAvailable = car.status === 'Available'

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-xl hover:shadow-slate-950/10 dark:border-slate-800/90 dark:bg-[#111827] dark:hover:border-slate-700 dark:hover:shadow-black/40">
      {/* 16:10 Media Header */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
        {imgError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-800 to-slate-950 text-slate-400">
            <CarFront className="h-12 w-12 text-orange-500/70" />
            <span className="text-xs font-medium tracking-wide text-slate-300">
              {car.make} {car.model}
            </span>
          </div>
        ) : (
          <img
            src={car.image}
            alt={car.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}

        {/* Top-left optional slot (e.g., match score on Recommendations) */}
        {topSlot && <div className="absolute top-3 left-3">{topSlot}</div>}

        {/* Status Badge */}
        <span
          className={`absolute top-3 right-3 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold text-white shadow-md ${
            isAvailable ? 'bg-emerald-500' : 'bg-rose-500'
          }`}
        >
          {car.status}
        </span>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        {/* Category & Star Rating */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-orange-500 dark:text-orange-400">
            {car.category}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {car.rating.toFixed(1)}
          </span>
        </div>

        {/* Title */}
        <h3 className="mt-1.5 text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">
          {car.name}
        </h3>

        {/* Inline Spec Icons */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Fuel className="h-3.5 w-3.5" />
            {car.fuel}
          </span>
          <span className="inline-flex items-center gap-1">
            <Gauge className="h-3.5 w-3.5" />
            {car.transmission}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {car.year}
          </span>
        </div>

        {/* Optional Extra Content (e.g., "Why this car?" reason block) */}
        {bottomSlot && <div className="mt-4">{bottomSlot}</div>}

        {/* Price + CTA Row */}
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              ${car.pricePerDay}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              /day
            </span>
          </div>

          <Link
            to={`/cars/${car.id}`}
            className="inline-flex items-center justify-center rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-orange-500/20 transition-colors hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#111827]"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  )
}
