/**
 * Skeleton Loader Component
 * Shows placeholder UI while content is loading
 */
export default function SkeletonLoader({ type = 'card', count = 1 }) {
  const skeletons = {
    card: (
      <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10 animate-pulse">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 bg-slate-300 dark:bg-slate-700 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-3/4" />
            <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-1/2" />
          </div>
        </div>
        <div className="space-y-2">
          <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded" />
          <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-5/6" />
        </div>
      </div>
    ),
    list: (
      <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl p-4 border border-white/10 animate-pulse">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-300 dark:bg-slate-700 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-1/2" />
            <div className="h-2 bg-slate-300 dark:bg-slate-700 rounded w-3/4" />
          </div>
        </div>
      </div>
    ),
    message: (
      <div className="flex gap-3 animate-pulse">
        <div className="w-8 h-8 bg-slate-300 dark:bg-slate-700 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-1/4" />
          <div className="h-10 bg-slate-300 dark:bg-slate-700 rounded-xl w-2/3" />
        </div>
      </div>
    ),
    grid: (
      <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl overflow-hidden border border-white/10 animate-pulse">
        <div className="aspect-square bg-slate-300 dark:bg-slate-700" />
        <div className="p-4 space-y-2">
          <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-3/4" />
          <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-1/2" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>{skeletons[type]}</div>
      ))}
    </div>
  )
}
