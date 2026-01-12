/**
 * Loading Spinner Component
 * Shows during suspense fallback or loading states
 */
export default function LoadingSpinner({ size = 'md', text = 'Loading...' }) {
  const sizes = {
    sm: 'w-6 h-6',
    md: 'w-12 h-12',
    lg: 'w-16 h-16'
  }

  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className={`${sizes[size]} border-4 border-slate-200 dark:border-slate-700 border-t-[#0d59f2] rounded-full animate-spin`} />
      {text && (
        <p className="mt-4 text-slate-600 dark:text-slate-400 text-sm">{text}</p>
      )}
    </div>
  )
}
