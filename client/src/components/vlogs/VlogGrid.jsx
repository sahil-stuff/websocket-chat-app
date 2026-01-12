import { useEffect, useRef } from 'react'

export default function VlogGrid({ vlogs, onLoadMore, hasMore, loading, children }) {
  const observerTarget = useRef(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          onLoadMore?.()
        }
      },
      { threshold: 0.1 }
    )

    if (observerTarget.current) {
      observer.observe(observerTarget.current)
    }

    return () => {
      if (observerTarget.current) {
        observer.unobserve(observerTarget.current)
      }
    }
  }, [hasMore, loading, onLoadMore])

  if (!vlogs?.length && !loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-20 h-20 rounded-full bg-slate-200 dark:bg-white/5 flex items-center justify-center mb-4">
          <span className="material-symbols-outlined text-4xl text-slate-400">video_library</span>
        </div>
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">No vlogs yet</h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 text-center max-w-sm">
          Start creating vlogs to share your content with the world!
        </p>
      </div>
    )
  }

  return (
    <div>
      {/* Grid Layout - Responsive */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {children}
      </div>

      {/* Loading Skeletons */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-video bg-slate-200 dark:bg-white/5 rounded-xl mb-3" />
              <div className="flex gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-white/5 flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 dark:bg-white/5 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 dark:bg-white/5 rounded w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Infinite Scroll Trigger */}
      {hasMore && <div ref={observerTarget} className="h-10" />}
    </div>
  )
}
