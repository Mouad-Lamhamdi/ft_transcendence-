export function CarCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full animate-pulse flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800/90 dark:bg-[#111827]"
    >
      {/* 16:10 Image Skeleton */}
      <div className="relative aspect-[16/10] w-full bg-slate-200 dark:bg-slate-800">
        <div className="absolute top-3 right-3 h-6 w-20 rounded-full bg-slate-300 dark:bg-slate-700" />
      </div>

      {/* Body Skeleton */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between">
          <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3 w-10 rounded bg-slate-200 dark:bg-slate-800" />
        </div>

        <div className="mt-2.5 h-5 w-3/4 rounded bg-slate-300 dark:bg-slate-700/80" />

        <div className="mt-3 flex items-center gap-3">
          <div className="h-3.5 w-16 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-20 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-12 rounded bg-slate-200 dark:bg-slate-800" />
        </div>

        <div className="mt-auto flex items-center justify-between pt-6">
          <div className="h-6 w-20 rounded bg-slate-300 dark:bg-slate-700/80" />
          <div className="h-9 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  )
}

export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <CarCardSkeleton key={index} />
      ))}
    </div>
  )
}
