import { useEffect } from 'react'
import { createPortal } from 'react-dom'

/**
 * Toast Notification Component
 * Beautiful glassmorphism toast notifications
 * 
 * @param {string} type - 'success' | 'error' | 'warning' | 'info'
 * @param {string} message - Toast message
 * @param {function} onClose - Callback when toast closes
 * @param {number} duration - Auto-close duration in ms (default: 4000)
 */
export default function Toast({ type = 'info', message, onClose, duration = 4000 }) {
  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        onClose?.()
      }, duration)
      return () => clearTimeout(timer)
    }
  }, [duration, onClose])

  const icons = {
    success: 'check_circle',
    error: 'error',
    warning: 'warning',
    info: 'info'
  }

  const colors = {
    success: 'from-green-500/20 to-emerald-500/20 border-green-500/30 text-green-600 dark:text-green-400',
    error: 'from-red-500/20 to-rose-500/20 border-red-500/30 text-red-600 dark:text-red-400',
    warning: 'from-yellow-500/20 to-amber-500/20 border-yellow-500/30 text-yellow-600 dark:text-yellow-400',
    info: 'from-blue-500/20 to-indigo-500/20 border-blue-500/30 text-blue-600 dark:text-blue-400'
  }

  return createPortal(
    <div className="fixed top-4 right-4 z-[9999] animate-slide-in-right">
      <div className={`
        min-w-[320px] max-w-md
        backdrop-blur-xl bg-gradient-to-br ${colors[type]}
        border rounded-2xl shadow-2xl
        p-4 flex items-start gap-3
      `}>
        <span className="material-symbols-outlined text-2xl flex-shrink-0">
          {icons[type]}
        </span>
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            {message}
          </p>
        </div>
        <button
          onClick={onClose}
          className="flex-shrink-0 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <span className="material-symbols-outlined text-xl">close</span>
        </button>
      </div>
    </div>,
    document.body
  )
}
