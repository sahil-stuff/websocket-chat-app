import { createContext, useContext, useState, useCallback } from 'react'
import Toast from '../components/ui/Toast'

/**
 * Toast Context
 * Global toast notification system
 * 
 * Usage anywhere in the app:
 * import { useToast } from '../contexts/ToastContext'
 * 
 * const toast = useToast()
 * toast.success('Operation successful!')
 * toast.error('Something went wrong')
 * toast.warning('Please be careful')
 * toast.info('Here is some information')
 */

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const showToast = useCallback((type, message, duration = 4000) => {
    const id = Date.now() + Math.random() // Ensure unique ID
    setToasts(prev => [...prev, { id, type, message, duration }])
    
    // Auto-remove after duration
    if (duration > 0) {
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id))
      }, duration)
    }
  }, [])

  const hideToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const toast = {
    success: (message, duration) => showToast('success', message, duration),
    error: (message, duration) => showToast('error', message, duration),
    warning: (message, duration) => showToast('warning', message, duration),
    info: (message, duration) => showToast('info', message, duration),
    show: showToast,
    hide: hideToast
  }

  return (
    <ToastContext.Provider value={toast}>
      {children}
      
      {/* Toast Container - Fixed position */}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-3 pointer-events-none">
        {toasts.map((t, index) => (
          <div
            key={t.id}
            className="pointer-events-auto"
            style={{
              animation: 'slideInRight 0.3s ease-out',
              animationDelay: `${index * 0.05}s`,
              animationFillMode: 'backwards'
            }}
          >
            <Toast
              type={t.type}
              message={t.message}
              duration={0} // Handled by context
              onClose={() => hideToast(t.id)}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

/**
 * Hook to use toast notifications
 * @returns {Object} Toast methods (success, error, warning, info, show, hide)
 */
export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return context
}

export default ToastContext
