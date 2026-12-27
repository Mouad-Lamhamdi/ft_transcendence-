import { useEffect, useState } from 'react'
import { CheckCircle2, CircleAlert, RefreshCw, Sparkles } from 'lucide-react'
import type { CarRecommendation } from '../types'
import { fetchRecommendations } from '../services/recService'
import { getApiErrorMessage } from '../services/api'
import { CarCard } from '../components/ui/CarCard'
import { SkeletonGrid } from '../components/ui/Skeleton'

export function RecommendationsPage() {
  const [items, setItems] = useState<CarRecommendation[]>([])
  const [reloadKey, setReloadKey] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchRecommendations(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setItems(data)
        }
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(getApiErrorMessage(requestError, 'Could not load recommendations.'))
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })
    return () => controller.abort()
  }, [reloadKey])

  const handleRefresh = () => {
    setError(null)
    setIsLoading(true)
    setReloadKey((prev) => prev + 1)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Recommendations
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Picks generated for your account.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading}
          className="inline-flex cursor-pointer items-center gap-2 self-start rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-orange-500/50 hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto dark:border-slate-700 dark:bg-[#111827] dark:text-white dark:hover:border-orange-500/50 dark:hover:text-orange-400"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin text-orange-500' : ''}`} />
          <span>{isLoading ? 'Refreshing…' : 'Refresh Picks'}</span>
        </button>
      </div>

      {/* Recommendations Grid */}
      <div className="mt-8">
        {error ? (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{error}</p>
          </div>
        ) : isLoading ? (
          <SkeletonGrid count={6} />
        ) : items.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300">
            No recommendations are available right now.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((rec) => (
              <CarCard
                key={rec.id}
                car={rec.car}
                topSlot={
                  <span className="inline-flex items-center gap-1 rounded-full border border-orange-400/40 bg-[#0b1120]/85 px-2.5 py-1 text-xs font-bold text-orange-400 backdrop-blur-sm">
                    <Sparkles className="h-3 w-3" />
                    {rec.matchScore}% Match
                  </span>
                }
                bottomSlot={
                  <div className="rounded-xl border border-orange-500/20 bg-orange-500/6 p-3.5 dark:bg-orange-500/8">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold tracking-wide text-orange-600 uppercase dark:text-orange-400">
                        Why this car?
                      </span>
                      <span className="rounded-md bg-orange-500/15 px-2 py-0.5 text-[10px] font-semibold text-orange-600 dark:text-orange-300">
                        {rec.reasonTag}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {rec.reason}
                    </p>
                    <ul className="mt-2.5 space-y-1">
                      {rec.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400"
                        >
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-500" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
