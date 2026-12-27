import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  ArrowLeft,
  BatteryCharging,
  Calendar,
  CarFront,
  CheckCircle2,
  CircleAlert,
  Fuel,
  Gauge,
  MapPin,
  ShieldCheck,
  Star,
  Users,
  Zap,
} from 'lucide-react'
import type { Car, CarReview, CarReviewSummary, Sentiment } from '../types'
import { createBooking } from '../services/bookingService'
import { fetchCarById } from '../services/carService'
import { useApp } from '../context/appContext'
import {
  createCarReview,
  fetchCarReviewSummary,
  fetchCarReviews,
} from '../services/reviewService'
import { getApiErrorMessage } from '../services/api'
import { CarImage } from '../components/ui/CarImage'

const SENTIMENT_STYLES: Record<Sentiment, string> = {
  positive: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  neutral: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
  negative: 'bg-rose-500/15 text-rose-700 dark:text-rose-400',
}

function toDateInputValue(offsetDays: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return date.toISOString().split('T')[0]
}

export function CarDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated } = useApp()

  const [loadedCar, setLoadedCar] = useState<Car | null>(null)
  const [loadedId, setLoadedId] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<{ id: string; message: string } | null>(null)
  const [reviews, setReviews] = useState<CarReview[]>([])
  const [reviewSummary, setReviewSummary] = useState<CarReviewSummary | null>(null)
  const [reviewsLoadedFor, setReviewsLoadedFor] = useState<string | null>(null)
  const [reviewsError, setReviewsError] = useState<{ id: string; message: string } | null>(null)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewSubmitError, setReviewSubmitError] = useState<string | null>(null)
  const [isBooking, setIsBooking] = useState(false)

  const [pickupDate, setPickupDate] = useState(() => toDateInputValue(1))
  const [returnDate, setReturnDate] = useState(() => toDateInputValue(4))
  const [includeInsurance, setIncludeInsurance] = useState(true)
  const [formError, setFormError] = useState<string | null>(null)

  const car = loadedId === id ? loadedCar : null
  const isLoading = Boolean(id) && loadedId !== id
  const currentLoadError =
    loadError && loadError.id === id ? loadError.message : null
  const isReviewsLoading = reviewsLoadedFor !== id
  const currentReviewsError =
    reviewsError && reviewsError.id === id ? reviewsError.message : null

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    fetchCarById(id, controller.signal)
      .then((found) => {
        if (!controller.signal.aborted) {
          setLoadedCar(found)
          setLoadedId(id)
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadedCar(null)
          setLoadError({
            id,
            message: getApiErrorMessage(error, 'Could not load this car.'),
          })
          setLoadedId(id)
        }
      })

    return () => controller.abort()
  }, [id])

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    Promise.allSettled([
      fetchCarReviews(id, controller.signal),
      fetchCarReviewSummary(id, controller.signal),
    ])
      .then(([reviewsResult, summaryResult]) => {
        if (!controller.signal.aborted) {
          if (reviewsResult.status === 'fulfilled') {
            setReviews(reviewsResult.value)
          }
          if (summaryResult.status === 'fulfilled') {
            setReviewSummary(summaryResult.value)
          }
          const errors = [reviewsResult, summaryResult]
            .filter((result) => result.status === 'rejected')
            .map((result) =>
              getApiErrorMessage(
                result.reason,
                'Could not load car reviews.',
              ),
            )
          setReviewsError(
            errors.length ? { id, message: errors.join(' ') } : null,
          )
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setReviewsLoadedFor(id)
      })
    return () => controller.abort()
  }, [id])

  const handleReviewSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!id || !isAuthenticated || reviewSubmitting) return
    setReviewSubmitError(null)
    setReviewSubmitting(true)
    try {
      const review = await createCarReview(id, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      })
      if (review.status === 'hidden') {
        setReviewSubmitError(
          `Your review was not published. ${review.moderation_reason ?? ''} You can edit it and try again.`,
        )
        return
      }
      setReviewComment('')
      const [reviewsResult, summaryResult] = await Promise.allSettled([
        fetchCarReviews(id),
        fetchCarReviewSummary(id),
      ])
      if (reviewsResult.status === 'fulfilled') {
        setReviews(reviewsResult.value)
      }
      if (summaryResult.status === 'fulfilled') {
        setReviewSummary(summaryResult.value)
      }
      const refreshErrors = [reviewsResult, summaryResult]
        .filter((result) => result.status === 'rejected')
        .map((result) =>
          getApiErrorMessage(result.reason, 'Could not refresh car reviews.'),
        )
      setReviewsError(
        refreshErrors.length ? { id, message: refreshErrors.join(' ') } : null,
      )
    } catch (error) {
      setReviewSubmitError(getApiErrorMessage(error, 'Could not submit your review.'))
    } finally {
      setReviewSubmitting(false)
    }
  }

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
        {currentLoadError ? (
          <CircleAlert className="mx-auto h-12 w-12 text-rose-500" />
        ) : (
          <CarFront className="mx-auto h-12 w-12 text-orange-500" />
        )}
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">
          {currentLoadError ? 'Could Not Load Vehicle' : 'Vehicle Not Found'}
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {currentLoadError ?? 'The requested vehicle could not be found in the showroom catalog.'}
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
  const averageRating =
    reviews.reduce((sum, review) => sum + review.rating, 0) / (reviews.length || 1)

  const handleBookNow = async () => {
    setFormError(null)
    if (dayCount <= 0) {
      setFormError('Please select a return date after the pick-up date.')
      return
    }

    if (!isAuthenticated) {
      navigate('/auth', { state: { from: `/cars/${car.id}` } })
      return
    }

    setIsBooking(true)
    try {
      await createBooking({ carId: car.id, pickupDate, returnDate, includeInsurance })
      navigate('/dashboard', { state: { justBooked: car.name } })
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Could not book this car.'))
    } finally {
      setIsBooking(false)
    }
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
            <CarImage src={car.image} alt={car.name} className="h-full w-full" />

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

            <button
              type="button"
              onClick={() => void handleBookNow()}
              disabled={!isAvailable || isBooking}
              className="mt-5 w-full cursor-pointer rounded-xl bg-orange-500 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:shadow-none"
            >
              {!isAvailable
                ? 'Currently Rented'
                : isBooking
                  ? 'Booking…'
                  : isAuthenticated
                    ? 'Confirm Booking'
                    : 'Sign In to Book'}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              {isAuthenticated
                ? 'Booking will appear immediately in your Dashboard.'
                : 'You will be redirected to Sign In before confirming.'}
            </p>
          </div>
        </aside>
      </div>

      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#111827]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Customer Reviews
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {reviews.length > 0
                ? `${averageRating.toFixed(1)} / 5 from ${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'}`
                : 'Reviews for this car'}
            </p>
          </div>
          {reviewSummary && reviewSummary.total > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="text-slate-600 dark:text-slate-300">
                {reviewSummary.positive_percent}% positive
              </span>
              {(['positive', 'neutral', 'negative'] as const).map((sentiment) => (
                <span
                  key={sentiment}
                  className={`rounded-full px-2.5 py-1 ${SENTIMENT_STYLES[sentiment]}`}
                >
                  {reviewSummary[sentiment]} {sentiment}
                </span>
              ))}
            </div>
          )}
        </div>

        {currentReviewsError && (
          <p role="alert" className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">
            {currentReviewsError}
          </p>
        )}

        {isReviewsLoading ? (
          <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">
            Loading reviews…
          </p>
        ) : reviews.length === 0 ? (
          <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">
            No reviews yet.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="border-t border-slate-200 pt-4 first:border-0 first:pt-0 dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {review.author}
                    </p>
                    {review.sentiment && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${SENTIMENT_STYLES[review.sentiment]}`}
                      >
                        {review.sentiment}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-amber-500">
                    <Star className="h-4 w-4 fill-current" />
                    {review.rating}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {review.comment}
                </p>
                <time className="mt-2 block text-xs text-slate-400">
                  {new Date(review.created_at).toLocaleDateString()}
                </time>
              </article>
            ))}
          </div>
        )}

        {isAuthenticated ? (
          <form onSubmit={(event) => void handleReviewSubmit(event)} className="mt-7 border-t border-slate-200 pt-5 dark:border-slate-800">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Write a review
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-[150px_1fr]">
              <label className="text-sm text-slate-600 dark:text-slate-300">
                Rating
                <select
                  value={reviewRating}
                  onChange={(event) => setReviewRating(Number(event.target.value))}
                  className="mt-1 block w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0b1120]"
                >
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <option key={rating} value={rating}>
                      {rating} / 5
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm text-slate-600 dark:text-slate-300">
                Comment
                <textarea
                  required
                  value={reviewComment}
                  onChange={(event) => setReviewComment(event.target.value)}
                  rows={3}
                  minLength={3}
                  maxLength={1000}
                  className="mt-1 block w-full resize-y rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0b1120]"
                />
              </label>
            </div>
            {reviewSubmitError && (
              <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-300">
                {reviewSubmitError}
              </p>
            )}
            <button
              type="submit"
              disabled={reviewSubmitting || !reviewComment.trim()}
              className="mt-4 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {reviewSubmitting ? 'Checking your review…' : 'Submit review'}
            </button>
          </form>
        ) : (
          <p className="mt-7 border-t border-slate-200 pt-5 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">
            <Link
              to="/auth"
              state={{ from: `/cars/${id}` }}
              className="font-semibold text-orange-600 hover:underline dark:text-orange-400"
            >
              Sign in
            </Link>{' '}
            to leave a review.
          </p>
        )}
      </section>
    </div>
  )
}
